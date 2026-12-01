import { useEffect, useRef, useState, useCallback } from 'react';
import { Editor } from '@tiptap/react';
import { saveNotes } from '../apiCalls';
import { useToast } from '@/app/external/hooks/use-toast';
import { DEMO_MODE } from '@/lib/demo';

export type SaveStatus = 'saved' | 'saving' | 'error' | 'idle';

interface UseAutoSaveProps {
  editor: Editor | null;
  videoId: string;
  autoSaveDelay?: number;
}

interface UseAutoSaveReturn {
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;
  performSave: () => Promise<void>;
  handleRetry: () => void;
}

const AUTOSAVE_DELAY = 3000; // 3 seconds

export function useAutoSave({
  editor,
  videoId,
  autoSaveDelay = AUTOSAVE_DELAY,
}: UseAutoSaveProps): UseAutoSaveReturn {
  const { toast } = useToast();
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isSavingRef = useRef(false);
  const hasUnsavedChangesRef = useRef(false);

  // Auto-save function
  const performSave = useCallback(async () => {
    // The read-only demo never saves notes.
    if (!editor || isSavingRef.current || DEMO_MODE) return;

    const content = editor.getJSON();
    const contentHtml = editor.getHTML();

    isSavingRef.current = true;
    setSaveStatus('saving');

    try {
      await saveNotes(videoId, {
        content,
        contentHtml,
      });

      setSaveStatus('saved');
      setLastSavedAt(new Date());
      hasUnsavedChangesRef.current = false;
    } catch (error) {
      console.error('Failed to save notes:', error);
      setSaveStatus('error');
      toast({
        title: "Failed to save notes",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      isSavingRef.current = false;
    }
  }, [editor, videoId, toast]);

  // Retry save on error
  const handleRetry = useCallback(() => {
    performSave();
  }, [performSave]);

  // Debounced auto-save on content change (none in the read-only demo, whose edits are never saved)
  useEffect(() => {
    if (!editor || DEMO_MODE) return;

    const handleUpdate = () => {
      hasUnsavedChangesRef.current = true;
      
      // Clear existing timeout
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // Set new timeout for auto-save
      saveTimeoutRef.current = setTimeout(() => {
        performSave();
      }, autoSaveDelay);
    };

    editor.on('update', handleUpdate);

    return () => {
      editor.off('update', handleUpdate);
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [editor, performSave, autoSaveDelay]);

  // Save on page unload if there are unsaved changes
  useEffect(() => {
    if (DEMO_MODE) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChangesRef.current && !isSavingRef.current) {
        e.preventDefault();
        e.returnValue = '';
        // Trigger immediate save
        performSave();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [performSave]);

  // Save when component unmounts
  useEffect(() => {
    return () => {
      if (hasUnsavedChangesRef.current && !isSavingRef.current) {
        performSave();
      }
    };
  }, [performSave]);

  return {
    saveStatus,
    lastSavedAt,
    performSave,
    handleRetry,
  };
}