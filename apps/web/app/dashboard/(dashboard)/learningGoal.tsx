'use client'

import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/app/external/components/dialog'
import { Button } from '@/app/external/components/button'
import { Input } from '@/app/external/components/input'
import { Textarea } from '@/app/external/components/textarea'
import { useToast } from '@/app/external/hooks/use-toast'
import { X, Plus, CheckCircle2, Circle, Target, ChevronDown, ChevronUp, Pin } from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchGoals, createGoal, updateGoal, deleteGoal, updateGoalSteps, pinGoal, Goal as GoalType } from '@/lib/apicalls'
import {AlertDialog,AlertDialogAction,AlertDialogCancel,AlertDialogContent,AlertDialogDescription,AlertDialogFooter,AlertDialogHeader,AlertDialogTitle,AlertDialogTrigger,} from "@/app/external/components/alert-dialog"
import { ScrollArea } from "@/app/external/components/scroll-area"
import { ReloadIcon } from "@radix-ui/react-icons"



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
  const [expandedGoal, setExpandedGoal] = useState<string | null>(null);
  const [showAllGoals, setShowAllGoals] = useState(false);
  const [currentGoalId, setCurrentGoalId] = useState<string | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  
  
  // Fetch goals with pagination
  const { data, isLoading: isGoalsLoading } = useQuery({
    queryKey: ['goals', currentPage],
    queryFn: () => fetchGoals(currentPage)
  });
  
  // First, update the data extraction to include firstGoal and displayedGoal
  const {goals} = data || { goals: [] };
  const pinnedGoal = goals.find(goal => goal.pinned);
  const firstGoal = (currentPage === 1 && goals.length > 0)  ? goals[0] : null;
  const displayedGoal = pinnedGoal || firstGoal
  
  // effect to expand the goal
  useEffect(() => {
    if (displayedGoal) {
      setExpandedGoal(displayedGoal.id!);
    }
  }, [displayedGoal]);
  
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
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create goal",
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
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update goal",
        variant: "destructive"
      });
    }
  });
  
  // Update steps mutation (for toggling completion)
  const updateStepsMutation = useMutation({
    mutationFn: updateGoalSteps,
    onMutate: async ({ goalId, steps }) => {      
        // Snapshot the previous value
        const previousGoals = queryClient.getQueryData(['goals', currentPage]);
        
        // Optimistically update to the new value
        queryClient.setQueryData(['goals', currentPage], (old: {goals: GoalType[], hasMore: boolean}) => {
          // Check if old.goals exists and is an array
          if (!old || !old.goals || !Array.isArray(old.goals)) {
            console.error("Unexpected data structure:", old);
            return old; // Return unchanged if structure is unexpected
          }
          
          return {
            ...old,
            goals: old.goals.map(goal => {
              if (goal.id === goalId) {
                return { ...goal, steps };
              }
              return goal;
            })
          };
        });
        
        // Return context with snapshot for potential rollback
        return { previousGoals };
    },
    onError: (err, variables, context) => {
      // Roll back to the previous state if mutation fails
      console.error("Step update failed:", err);
      if (context?.previousGoals) {
        queryClient.setQueryData(['goals', currentPage], context.previousGoals);
      }
      
      toast({
        title: "Error",
        description: "Failed to update step",
        variant: "destructive"
      });
    },
    onSettled: () => {
      // Always refetch to synchronize with server
      queryClient.invalidateQueries({ queryKey: ['goals'] });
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
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete goal",
        variant: "destructive"
      });
    }
  });
  
  // Pin goal mutation
  const pinGoalMutation = useMutation({
    mutationFn: pinGoal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals', currentPage] });
      setExpandedGoal(null); // Reset expanded goal, this is specifically added for when new goal is pinned on next page
    
      toast({
        title: "Goal Updated",
        description: "Your focus goal has been updated."
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update goal focus",
        variant: "destructive"
      });
    }
  });

  // Helper function to toggle pin status
  
  
  // Determine if any loading state is active
  const isCreating = createGoalMutation.isPending;
  const isUpdating = updateGoalMutation.isPending;
  const isDeleting = deleteGoalMutation.isPending;
  
  const openModal = (editing: boolean = false, goal?: GoalType) => {
    if (editing && goal) {
      setFormData({
        title: goal.title,
        description: goal.description,
        targetDate: goal.targetDate,
        steps: goal.steps
      });
      setCurrentGoalId(goal.id!);
      setIsEditing(true);
    } else {
      setFormData({
        title: '',
        description: '',
        targetDate: '',
        steps: [{ id: crypto.randomUUID(), text: '', completed: false }]
      });
      setCurrentGoalId(null);
      setIsEditing(false);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setIsEditing(false);
    setCurrentGoalId(null);
  };

  // Calculate progress percentage
  const calculateProgress = (goal: GoalType) => {
    if (!goal.steps || goal.steps.length === 0) return 0;
    const completedSteps = goal.steps.filter(step => step.completed).length;
    return Math.round((completedSteps / goal.steps.length) * 100);
  };
  
  // Toggle goal expansion in the list
  const toggleGoalExpansion = (goalId: string) => {
    setExpandedGoal(expandedGoal === goalId ? null : goalId);
  };
  
  // Form handling functions
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleStepChange = (id: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      steps: prev.steps?.map(step => 
        step.id === id ? { ...step, text: value } : step
      ) || []
    }));
  };


  
  const addStep = () => {
    setFormData(prev => ({
      ...prev,
      steps: [...(prev.steps || []), { id: crypto.randomUUID(), text: '', completed: false }]
    }));
  };
  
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
    
    if (isEditing && currentGoalId) {
      updateGoalMutation.mutate({
        goalId: currentGoalId,
        ...goalData
      });
    } else {
      createGoalMutation.mutate(goalData);
    }
  };
  // Form handling functions end


  const handleDeleteGoal = async (goalId: string) => {
    await deleteGoalMutation.mutateAsync({ goalId });
    // naivgate to previous page if the current page is empty after deletion
    if (goals.length === 1 && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  // Toggle step completion
  const toggleStepCompletion = (goalId: string, stepId: string) => {
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return;
    
    const updatedSteps = goal.steps.map(step => 
      step.id === stepId ? { ...step, completed: !step.completed } : step
    );
    
    updateStepsMutation.mutate({
      goalId,
      steps: updatedSteps
    });
  };

  const handleTogglePin =  (goalId: string, currentPinned: boolean) => {
        pinGoalMutation.mutate({
        goalId,
        pinned: !currentPinned
        })
   };

  // Render a single goal (expanded or collapsed)
  const renderGoal = (goal: GoalType, isPinned = false) => {
    const isExpanded = expandedGoal === goal.id;

    return (
      <div 
        key={goal.id} 
        className="border border-orange-100 rounded-lg bg-amber-50 overflow-hidden mb-3 "
      >
        {/* Goal header - always visible */}
        <div 
          className={`p-3 flex items-center justify-between ${isPinned ? 'bg-amber-50' : ''}`}
          onClick={() => toggleGoalExpansion(goal.id!)}
        >
          <div className="flex items-center gap-2 flex-1 cursor-pointer">
            <div className={` px-2 h-8 rounded-full flex items-center justify-center ${
              goal.pinned ? 'bg-amber-100 text-amber-600' : 'bg-orange-100 text-orange-600'
            }`}>
              {calculateProgress(goal)}%
            </div>
            <h4 className="font-medium text-orange-900 truncate">
              {goal.title}
            </h4>
            { goal.id === displayedGoal?.id && (
              <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                Focus
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleTogglePin(goal.id!, goal.pinned || false);
              }}
              className={`text-amber-600 hover:text-amber-800 p-1 rounded-full ${goal.pinned ? 'bg-amber-100' : ''}`}
              title={goal.pinned ? "Unpin" : "Set as focus"}
            >
            {goal.pinned ? <Pin size={16} fill="currentColor" /> : <Pin size={16} />}
            </button>
            
            {isExpanded ? (
              <ChevronUp className="h-5 w-5 text-orange-600 hover:bg-orange-100 rounded-full cursor-pointer" />
            ) : (
              <ChevronDown className="h-5 w-5 text-orange-600 hover:bg-orange-100 rounded-full cursor-pointer" />
            )}
          </div>
        </div>
        
        {/* Expanded goal content */}
        {isExpanded && (
          <div className="px-4 pb-4 border-t border-orange-100 bg-[#fffcf6]">
            {goal.description && (
              <p className="text-sm text-orange-700 mt-3">{goal.description}</p>
            )}

            {goal.targetDate && (
              <div className="flex items-center gap-1 text-sm text-orange-800 mt-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>Target: {new Date(goal.targetDate).toLocaleDateString()}</span>
              </div>
            )}
            
            {/* Progress bar */}
            <div className="h-1.5 w-full bg-orange-100 rounded-full overflow-hidden mt-3">
              <div 
                className="h-full bg-orange-600 transition-all duration-500"
                style={{ width: `${calculateProgress(goal)}%` }}
              ></div>
            </div>

            {/* Step checklist */}
            <div className="mt-3 max-h-48 overflow-y-auto">
              {goal.steps.map((step) => (
                <div 
                  key={step.id}
                  className="flex items-start gap-2.5 py-2 border-b border-orange-100 last:border-0"
                >
                  <button 
                    onClick={() => toggleStepCompletion(goal.id!, step.id)}
                    className="mt-0.5 flex-shrink-0 text-orange-600"
                  >
                    {step.completed ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div 
                    className={`text-sm ${step.completed ? 'text-orange-500 line-through' : 'text-orange-800'}`}
                  >
                    {step.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Action buttons */}
            <div className="flex justify-end mt-3 pt-2">
              <div className="flex gap-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openModal(true, goal);
                  }} 
                  className="text-xs text-orange-600 hover:text-orange-800"
                >
                  Edit
                </button>
                <AlertDialog open={isDeleteAlertOpen}>
                  <AlertDialogTrigger asChild>
                    <button 
                      onClick={() => setIsDeleteAlertOpen(true)}
                      className="text-xs text-orange-600 hover:text-orange-800"
                    >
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
                      <AlertDialogCancel onClick={() => setIsDeleteAlertOpen(false)}>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={async () => {
                            await handleDeleteGoal(goal.id!)
                            setIsDeleteAlertOpen(false);
                        }}
                        className="bg-red-500 hover:bg-red-600 text-white"
                      >
                        {isDeleting ? (
                          <>
                            <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />
                            Deleting...
                          </>
                        ) : (
                          "Delete"
                        )}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-lg border border-orange-100 p-5 mt-6">
      <div className="flex items-center justify-between mb-4">
        <div className='flex items-center gap-2'>
          <Target className="h-6 w-6 text-orange-600" />
          <h3 className="font-medium text-orange-900">Learning Goals</h3>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            onClick={() => setShowAllGoals(!showAllGoals)}
            variant="outline"
            size="sm"
            className="text-orange-700 border-orange-200"
          >
            {showAllGoals ? (
              <>
                <ChevronUp className="mr-1 h-4 w-4" />
                Collapse
              </>
            ) : (
              <>
                <ChevronDown className="mr-1 h-4 w-4" />
                View All Goals
              </>
            )}
          </Button>
          
          <Button 
            onClick={() => openModal()}
            className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Goal
          </Button>
        </div>
      </div>
      
      {isGoalsLoading ? (
        <div className="flex justify-center py-10">
          <ReloadIcon className="h-8 w-8 animate-spin text-orange-500" />
        </div>
      ) : (
        <>
          {/* No goals state */}
          {(!goals || goals.length === 0) && (
            <div className="text-center py-8">
              <p className="text-sm text-orange-800 mb-4">
                Setting clear learning goals increases your chances of success by 70%.
              </p>
              <Button 
                onClick={() => openModal()}
                className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white"
              >
                <Plus className="h-4 w-4 mr-1" />
                Set Your First Goal
              </Button>
            </div>
          )}
          
          {/* Display pinned goal (if any) when not showing all */}
          {!showAllGoals && displayedGoal && (
            <div>
              {renderGoal(displayedGoal, displayedGoal === pinnedGoal)}
            </div>
          )}
          
          {/* All goals scrollable section */}
          {showAllGoals && goals.length > 0 && (
            <div className="flex flex-col h-[450px]">
              <ScrollArea 
                className="flex-grow pr-4"
              >
                {goals.map(goal => renderGoal(goal))}
              </ScrollArea>
              
              {/* Fixed pagination container - always shown */}
              <div className="flex justify-between items-center mt-4 pt-2 border-t border-orange-100 h-[40px]">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="border-amber-200 text-amber-700"
                >
                  Previous
                </Button>
                
                <span className="text-sm text-amber-700">Page {currentPage}</span>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => p + 1)}
                  disabled={!data?.hasMore}
                  className="border-amber-200 text-amber-700"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
      
      {/* Modal for creating/editing goals */}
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
                      className="flex-grow text-sm py-5"
                      data-step-id={step.id}
                    />
                    
                    {formData.steps && formData.steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeStep(step.id)}
                        className="p-2 bg-red-50 text-red-500 rounded-md hover:bg-red-100"
                      >
                        <X className="h-5 w-5" />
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