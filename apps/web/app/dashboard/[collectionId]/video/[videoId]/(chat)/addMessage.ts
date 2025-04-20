import { useQueryClient } from "@tanstack/react-query";
import { useMutation , InfiniteData } from "@tanstack/react-query"
import { sendMessage, SendMessageInput } from "@/lib/apicalls"
import { useToast } from "@/app/external/hooks/use-toast"
import { Message } from "@/lib/apicalls";

 
type MessagesPage = Message[]; // Represents one page of messages
type MessagesData = InfiniteData<MessagesPage>;

export const useAddMessage = () => { 
    const queryClient = useQueryClient();
    const { toast } = useToast()

    return useMutation({
        mutationFn: (message: SendMessageInput) => sendMessage(message),   
        onMutate: async (newMessage: SendMessageInput) => {

            const tempMessage: Message = {
                id: 0, // Generate a temporary ID
                isUserMessage: true,
                message: newMessage.message,
                timeFrame: newMessage.timeFrame // Include timeFrame in the temporary message
            };

            // Create AI loading message with special ID
            const tempLoadingMessage = {
                id: -1, // Special ID to identify loading message
                isUserMessage: false,
                message: "",
            };
        

            // Snapshot previous messages data for rollback in case of failure
            const previousMessages = queryClient.getQueryData<MessagesData>(["messages"]);

            // Optimistically update the cache with the new message
            queryClient.setQueryData<MessagesData>(["messages"], (data) => {
                if (!data) return data;
                return {...data, pages: [[ ...data.pages[0], tempMessage, tempLoadingMessage ], /* Temporarily add the new message to the first page */ ...data.pages.slice(1) ], };
            });
            //queryClient.setQueryData(['streamingState'], { isStreaming: false });
            return { previousMessages };
        },
        onError: (err, newMessage, context) => {
            // Rollback to previous state if mutation fails
            
            console.log('error occured:',err)
            if (context?.previousMessages) {
                queryClient.setQueryData(["messages"], context.previousMessages);
            }
            toast({
                variant: "destructive",
                title: "There was a problem sending this message.",
                description: "Please try again.",
                                
            })
            
        },
        onSuccess: async ({ reader }) => { 
            let aiResponse = '';

            try {
                // Process the streaming response
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    
                    const chunk = new TextDecoder().decode(value);
                    const lines = chunk.split('\n');
                    
                    for (const line of lines) {
                        if (line.startsWith('data: ')) {
                            try {
                                const jsonStr = line.slice(5);
                                const parsed = JSON.parse(jsonStr);
                                aiResponse += parsed.message;
                                
                                // Update UI with current response
                                queryClient.setQueryData<MessagesData>(["messages"], (data) => {
                                    if (!data) return data;
                                    
                                    const updatedPages = data.pages.map((page, pageIndex) => {
                                        if (pageIndex === 0) {
                                            // Find the temp Ai loading message
                                            const loadingIndex = page.findIndex(msg => msg.id === -1);                                           
                                            if (loadingIndex !== -1) {
                                                // Replace loading message with real response
                                                const updatedPage = [...page];
                                                updatedPage[loadingIndex] = {
                                                    id: -1,
                                                    isUserMessage: false,
                                                    message: aiResponse
                                                };
                                                return updatedPage;
                                            } else {
                                                // If message is not found (unlikely but possible)
                                                return page;
                                            }      
                                        }
                                        return page;
                                    });
                                    
                                    return { ...data, pages: updatedPages };
                                });
                            } catch (e) {
                                console.error('Error parsing message:', e);
                            }
                        }
                    }
                }
            } finally {
                reader.releaseLock();
                await queryClient.invalidateQueries({ queryKey: ["messages"], refetchType: "active" });
            }
        }
        
    })
}

