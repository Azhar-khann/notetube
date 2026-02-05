import StyledMarkdown from "@/app/collection/[collectionId]/video/[videoId]/components/StyledMarkdown"
import { Loader2 } from "lucide-react"

type MessageProps = {
    
    message: string,
    isUserMessage: boolean
    
}
export function Message({message, isUserMessage } :MessageProps){

    return(
        <>
            {!isUserMessage && 

            <div className="flex justify-start items-start my-16 ">
                <div className="flex  w-[90%] gap-4">
                    
                    {/* Check if this is a loading message */}
                    {message === "" ? (
                        <div className="flex items-center gap-2 py-2">
                            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                            <p className="text-base text-gray-400">Thinking...</p>
                        </div>
                    ) : (
                        <div className="text-base leading-relaxed  rounded-lg rounded-tl-none mt-2 w-full"> 
                        <StyledMarkdown content={message} ></StyledMarkdown>                 
                        </div>
                    )}
                </div>
            </div>
            }

            {isUserMessage && 
            
                <div className="flex justify-end items-start mr-10  ">

                    <div className=" flex max-w-full md:max-w-[60%]">
                        <p className=" text-[0.95rem] leading-relaxed font-[430] text-gray-700   ml-5  mt-1 bg-[#f1f0eb] p-4 rounded-xl">                   
                            {message}
                        </p>
                    </div>

                </div>
            } 

        </>
    )
}