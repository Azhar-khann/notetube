'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/app/external/components/dialog'
import { Button } from '@/app/external/components/button'
import { Input } from '@/app/external/components/input'
import { Textarea } from '@/app/external/components/textarea'
import { useToast } from '@/app/external/hooks/use-toast'
import { X, Plus, CheckCircle2, Circle, Target } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchGoals, createGoal, updateGoal, deleteGoal, updateGoalSteps, Goal as GoalType } from '@/lib/apicalls'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/app/external/components/alert-dialog"
import { ReloadIcon } from "@radix-ui/react-icons" // Add this import at the top

export function LearningGoal() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<GoalType>>({
    title: '',
    description: '',
    targetDate: '',
    steps: [{ id: crypto.randomUUID(), text: '', completed: false }]
  });
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);
  
  // Fetch goals
  const { data: goals } = useQuery({
    queryKey: ['goals'],
    queryFn: fetchGoals
  });
  
  // Get the first goal (assuming one goal per user for now)
  const currentGoal = goals && goals.length > 0 ? goals[0] : null;

  // Create goal mutation
  const createGoalMutation = useMutation({
    mutationFn: createGoal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast({
        title: "Goal Created",
        description: "Your learning goal has been created successfully."
      });
      closeModal();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create goal",
        variant: "destructive"
      });
    }
  });
  
  // Update goal mutation
  const updateGoalMutation = useMutation({
    mutationFn: updateGoal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast({
        title: "Goal Updated",
        description: "Your learning goal has been updated successfully."
      });
      closeModal();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update goal",
        variant: "destructive"
      });
    }
  });
  
  // Update steps mutation (for toggling completion)
  const updateStepsMutation = useMutation({
    mutationFn: updateGoalSteps,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update step",
        variant: "destructive"
      });
    }
  });
  
  // Delete goal mutation
  const deleteGoalMutation = useMutation({
    mutationFn: deleteGoal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      toast({
        title: "Goal Deleted",
        description: "Your learning goal has been deleted."
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete goal",
        variant: "destructive"
      });
    }
  });

  // Determine if any loading state is active
  const isCreating = createGoalMutation.isPending;
  const isUpdating = updateGoalMutation.isPending;
  const isDeleting = deleteGoalMutation.isPending;
  
  const openModal = (editing: boolean = false) => {
    if (editing && currentGoal) {
      setFormData({
        title: currentGoal.title,
        description: currentGoal.description,
        targetDate:currentGoal.targetDate,
        steps: currentGoal.steps
      });
      setIsEditing(true);
    } else {
      setFormData({
        title: '',
        description: '',
        targetDate: '',
        steps: [{ id: crypto.randomUUID(), text: '', completed: false }]
      });
      setIsEditing(false);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setIsEditing(false);
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Handle step change
  const handleStepChange = (id: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      steps: prev.steps?.map(step => 
        step.id === id ? { ...step, text: value } : step
      ) || []
    }));
  };
  
  // Add a new step
  const addStep = () => {
    setFormData(prev => ({
      ...prev,
      steps: [...(prev.steps || []), { id: crypto.randomUUID(), text: '', completed: false }]
    }));
  };
  
  // Remove a step
  const removeStep = (id: string) => {
    setFormData(prev => ({
      ...prev,
      steps: prev.steps?.filter(step => step.id !== id) || []
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title) {
      toast({
        title: "Error",
        description: "Please provide a goal title",
        variant: "destructive",
      });
      return;
    }
    
    // Filter out empty steps
    const validSteps = formData.steps?.filter(step => step.text.trim() !== '') || [];
    
    if (validSteps.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one step to your goal",
        variant: "destructive",
      });
      return;
    }
    
    const goalData = {
      title: formData.title || '',
      description: formData.description || '',
      targetDate: formData.targetDate || undefined,
      steps: validSteps
    };
    
    
    if (isEditing && currentGoal) {
      updateGoalMutation.mutate({
        goalId: currentGoal.id!,
        ...goalData
      });
    } else {
      createGoalMutation.mutate(goalData);
    }
  };
  
  const handleDeleteGoal = () => {
    if (!currentGoal || !currentGoal.id) return;
    deleteGoalMutation.mutate({ goalId: currentGoal.id });
    setIsDeleteAlertOpen(false);
  };

  // Toggle step completion using the backend API
  const toggleStepCompletion = (stepId: string) => {
    if (!currentGoal) return;
    
    // Prepare updated steps
    const updatedSteps = currentGoal.steps.map(step => 
      step.id === stepId ? { ...step, completed: !step.completed } : step
    );
    
    // Optimistic update for better UX
    queryClient.setQueryData(['goals'], (oldData: GoalType[] | undefined) => {
      if (!oldData) return [];
      return oldData.map(goal => 
        goal.id === currentGoal.id 
          ? { ...goal, steps: updatedSteps } 
          : goal
      );
    });
    
    // Call API to update steps
    updateStepsMutation.mutate({
      goalId: currentGoal.id!,
      steps: updatedSteps
    });
    
    // Find the step that was toggled for the toast message
    const stepIndex = currentGoal.steps.findIndex(s => s.id === stepId);
    const stepNumber = stepIndex + 1;
    const isCompleted = !currentGoal.steps[stepIndex].completed;
    
    toast({
      title: isCompleted ? "Step Completed" : "Step Unchecked",
      description: `Step ${stepNumber} ${isCompleted ? 'marked as complete' : 'marked as incomplete'}.`,
    });
  };

  // Calculate progress percentage
  const calculateProgress = (goal: GoalType) => {
    if (goal.steps.length === 0) return 0;
    const completedSteps = goal.steps.filter(step => step.completed).length;
    return Math.round((completedSteps / goal.steps.length) * 100);
  };

  return (
    <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-lg border border-orange-100 p-5 mt-6">
      <div className="flex items-center justify-between">
        <div className='flex items-center gap-2'>
        <Target className="h-6 w-6 text-orange-600" />
        <h3 className="font-medium text-orange-900">Current Learning Goal</h3>
        </div>
        <span className="text-xs text-orange-600 bg-orange-100 py-1 px-2 rounded-full">Focus</span>
      </div>
      
      {!currentGoal ? (
        // No goal set yet - show entry form
        <>
          <p className="text-sm text-orange-800 mt-2 mb-4">
            Setting a clear learning goal increases your chances of success by 70%.
          </p>
          
          <button 
            onClick={() => openModal()}
            className="px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg text-sm shadow-sm hover:from-orange-600 hover:to-amber-600 transition-all flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
            </svg>
            Set Learning Goal
          </button>
        </>
      ) : (
        // Goal is set - show progress and details
        <>
          <div className="mt-3">
            <h4 className="font-medium text-orange-900">{currentGoal.title}</h4>
            {currentGoal.description && (
              <p className="text-sm text-orange-700 mt-1">{currentGoal.description}</p>
            )}

            {/* Display target date if available */}
            {currentGoal.targetDate && (
              <div className="flex items-center gap-1 text-sm text-orange-800 mt-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>Target: {new Date(currentGoal.targetDate).toLocaleDateString() }</span>
              </div>
            )}
            
            <div className="flex items-center justify-between mb-2 mt-3">
              <span className="text-xs text-orange-700">
                {currentGoal.steps.filter(s => s.completed).length}/{currentGoal.steps.length} steps completed
              </span>
              <span className="text-xs font-medium text-orange-800">
                {calculateProgress(currentGoal)}%
              </span>
            </div>
            
            <div className="h-1.5 w-full bg-orange-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-orange-600 transition-all duration-500"
                style={{ width: `${calculateProgress(currentGoal)}%` }}
              ></div>
            </div>

            {/* Step checklist - Larger size */}
            <div className="mt-4 max-h-48 overflow-y-auto">
              {currentGoal.steps.map((step) => (
                <div 
                  key={step.id}
                  className="flex items-start gap-2.5 py-2.5 border-b border-orange-100 last:border-0"
                >
                  <button 
                    onClick={() => toggleStepCompletion(step.id)}
                    className="mt-0.5 flex-shrink-0 text-orange-600"
                  >
                    {step.completed ? (
                      <CheckCircle2 className="h-5 w-5" /> // Increased from h-4 w-4
                    ) : (
                      <Circle className="h-5 w-5" /> // Increased from h-4 w-4
                    )}
                  </button>
                  <div 
                    className={`text-sm ${step.completed ? 'text-orange-500 line-through' : 'text-orange-800'}`} // Increased from text-xs
                  >
                    {step.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end mt-3 pt-2">
              <div className="flex gap-3">
                <button
                  onClick={() => openModal(true)} 
                  className="text-xs text-orange-600 hover:text-orange-800"
                >
                  Edit
                </button>
                <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
                  <AlertDialogTrigger asChild>
                    <button className="text-xs text-orange-600 hover:text-orange-800">
                      Delete
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Learning Goal</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete this learning goal? This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                      
                      {/* Replace your action button with this */}
                      {isDeleting ? (
                        <Button disabled className="bg-red-500 text-white">
                          <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />
                          Deleting...
                        </Button>
                      ) : (
                        <AlertDialogAction 
                          onClick={handleDeleteGoal}
                          className="bg-red-500 hover:bg-red-600 text-white"
                        >
                          Delete
                        </AlertDialogAction>
                      )}
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </div>
        </>
      )}
      
      {/* Modal for creating/editing goals with steps */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-xl">{isEditing ? 'Edit Learning Goal' : 'Set New Learning Goal'}</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="space-y-2">
              <label htmlFor="title" className="text-sm font-medium text-gray-700">Goal Title</label>
              <Input
                id="title"
                name="title"
                value={formData.title}
                onChange={handleFormChange}
                placeholder="What do you want to learn?"
                className="w-full"
                required
              />
            </div>
            
            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium text-gray-700">Description</label>
              <Textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleFormChange}
                placeholder="What do you want to achieve?"
                className="w-full min-h-[80px]"
              />
            </div>
            
            {/* Add target date field */}
            <div className="space-y-2">
              <label htmlFor="targetDate" className="text-sm font-medium text-gray-700">Target Completion Date (Optional)</label>
              <Input
                id="targetDate"
                name="targetDate"
                type="date"
                value={formData.targetDate}
                onChange={handleFormChange}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">Steps to Complete</label>
              </div>
              
              <div className="space-y-2 max-h-[260px] overflow-y-auto border rounded-md p-3">
                {formData.steps?.map((step, index) => (
                  <div key={step.id} className="flex items-center gap-2">
                    <Input
                      value={step.text}
                      onChange={(e) => handleStepChange(step.id, e.target.value)}
                      placeholder={`Step ${index + 1}`}
                      className="flex-grow text-sm py-5" // Increased padding and text size
                      data-step-id={step.id}
                    />
                    
                    {formData.steps && formData.steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeStep(step.id)}
                        className="p-2 bg-red-50 text-red-500 rounded-md hover:bg-red-100" // Increased padding
                      >
                        <X className="h-5 w-5" /> {/* Increased from h-4 w-4 */}
                      </button>
                    )}
                  </div>
                ))}
                
                <button
                  type="button"
                  onClick={addStep}
                  className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 mt-1"
                >
                  <Plus className="h-3 w-3" /> Add step
                </button>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={closeModal} disabled={isCreating || isUpdating}>
                Cancel
              </Button>
              
              {/* Replace your submit button with this */}
              {isCreating || isUpdating ? (
                <Button disabled className="bg-gradient-to-r from-orange-500 to-amber-500">
                  <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />
                  {isEditing ? 'Updating...' : 'Creating...'}
                </Button>
              ) : (
                <Button type="submit" className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600">
                  {isEditing ? 'Update Goal' : 'Create Goal'}
                </Button>
              )}
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}