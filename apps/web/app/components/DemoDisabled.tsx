import { cn } from '@/lib/utils';
import { DEMO_MODE, DEMO_TOOLTIPS } from '@/lib/demo';

/**
 * Wraps a control that would save changes or call AI. Outside demo mode it renders the
 * control unchanged. In the read-only demo it looks exactly the same but does nothing: the
 * `inert` wrapper takes no clicks or keyboard focus (and, unlike `disabled`, triggers no
 * disabled styles), and a tooltip says why on hover or focus. A click on it stops here, so it
 * doesn't reach a parent either (a card that opens on click, a dialog's backdrop).
 *
 * Wrap only the control that saves, deletes, generates or calls AI. Controls that just open
 * or show something (a dialog, a menu, an edit form) stay usable in the demo.
 */
export default function DemoDisabled({
  children,
  tooltip = DEMO_TOOLTIPS.readOnly,
  side = 'top',
  align = 'center',
  className,
}: {
  children: React.ReactNode;
  tooltip?: string;
  side?: 'top' | 'bottom';
  align?: 'center' | 'end';
  className?: string;
}) {
  if (!DEMO_MODE) return <>{children}</>;
  return (
    <span
      tabIndex={0}
      aria-label={tooltip}
      onClick={(e) => e.stopPropagation()}
      // A named group: the tooltip shows on hovering this control, not any card it sits in that is a `group` too.
      className={cn('group/demo relative inline-flex cursor-not-allowed outline-none', className)}
    >
      {/* React 18 renders `inert` only as a string (its types say boolean, as in React 19). */}
      <span {...({ inert: '' } as object)} className="flex min-w-0 flex-1">
        {children}
      </span>
      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute z-50 whitespace-nowrap rounded-3xl bg-gray-800 px-3 py-1 text-xs text-white opacity-0 transition-opacity group-hover/demo:opacity-100 group-focus/demo:opacity-100',
          side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
          align === 'center' ? 'left-1/2 -translate-x-1/2' : 'right-0'
        )}
      >
        {tooltip}
      </span>
    </span>
  );
}
