import { useQueryClient } from "@tanstack/react-query";
import { useMutation, InfiniteData } from "@tanstack/react-query"
import { sendMessage } from "../apiCalls"
import { useToast } from "@/app/external/hooks/use-toast"
import { Message, SendMessageInput } from "../types";
import { useAuth } from "@clerk/nextjs";

type MessagesPage = Message[];
type MessagesData = InfiniteData<MessagesPage>;

export const useAddMessage = () => { 
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const { getToken } = useAuth();

    return useMutation({
        mutationFn: async (message: SendMessageInput) => {
            const token = await getToken();
            if (!token) throw new Error('No authentication token');
            return sendMessage(token, message);
        },   
        onMutate: async (newMessage: SendMessageInput) => {

            const tempMessage: Message = {
                id: "temp-" + Date.now(),
                isUserMessage: true,
                message: newMessage.message,
            };

            const tempLoadingMessage: Message = {
                id: "loading-" + Date.now(),
                isUserMessage: false,
                message: "", // Empty means loading state
            };
        
            const previousMessages = queryClient.getQueryData<MessagesData>(["messages", newMessage.videoId]);

            queryClient.setQueryData<MessagesData>(["messages", newMessage.videoId], (data) => {
                if (!data) {
                    return {
                        pages: [[tempMessage, tempLoadingMessage]],
                        pageParams: [undefined]
                    };
                }
                return {
                    ...data, 
                    pages: [[...data.pages[0], tempMessage, tempLoadingMessage], ...data.pages.slice(1)]
                };
            });
            
            return { previousMessages, loadingMessageId: tempLoadingMessage.id };
        },
        onError: (err, newMessage, context) => {
            console.log('error occured:', err)
            if (context?.previousMessages) {
                queryClient.setQueryData(["messages", newMessage.videoId], context.previousMessages);
            }
            toast({
                variant: "destructive",
                title: "There was a problem sending this message.",
                description: "Please try again.",
            })
        },
        onSuccess: async ({ reader }, variables, context) => { 
            let aiResponse = '';

            try {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    
                    const chunk = new TextDecoder().decode(value);
                    const lines = chunk.split('\n');
                    
                    for (const line of lines) {
                        if (line.startsWith('data: ')) {
                            try {
                                const jsonStr = line.slice(6).trim();
                                if (!jsonStr) continue;
                                
                                const parsed = JSON.parse(jsonStr);
                                aiResponse += parsed.message;
                                
                                // Update the message in real-time
                                queryClient.setQueryData<MessagesData>(["messages", variables.videoId], (data) => {
                                    if (!data) return data;
                                    
                                    const updatedPages = data.pages.map((page, pageIndex) => {
                                        if (pageIndex === 0) {
                                            return page.map(msg => {
                                                if (msg.id === context?.loadingMessageId) {
                                                    return {
                                                        ...msg,
                                                        message: aiResponse
                                                    };
                                                }
                                                return msg;
                                            });
                                        }
                                        return page;
                                    });
                                    
                                    return { ...data, pages: updatedPages };
                                });
                            } catch (e) {
                                console.error('Error parsing message:', e, 'Line:', line);
                            }
                        }
                    }
                }
            } catch (error) {
                console.error('Stream reading error:', error);
                throw error;
            } finally {
                reader.releaseLock();
                // Final refresh to ensure we have the complete message
                await queryClient.invalidateQueries({ 
                    queryKey: ["messages", variables.videoId], 
                    refetchType: "none" // Don't refetch, just mark as stale
                });
            }
        }
    })
}