import Image from "next/image"
import StyledMarkdown from "@/app/components/StyledMarkdown"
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
                <div className="flex w-full  sm:w-[80%] gap-4">
                    <div className="w-14 flex-shrink-0 ">
                        <Image src={'/avatar-brown.jpg'} alt="" width={36} height={36} className="my-1  rounded-full "/>
                    </div> 
                    {/* Check if this is a loading message */}
                    {message === "" ? (
                        <div className="flex items-center gap-2 py-2">
                            <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                            <p className="text-base text-gray-400">Thinking...</p>
                        </div>
                    ) : (
                        <p className="text-base leading-relaxed font-[400] text-[rgb(32 32 32)] font-sans rounded-lg rounded-tl-none mt-2 w-full"> 
                            <StyledMarkdown content={message} variant="message"></StyledMarkdown>                 
                        </p>
                    )}
                </div>
            </div>
            }

            {isUserMessage && 
            
                <div className="flex justify-end items-start mr-10  ">

                    <div className=" flex max-w-full md:max-w-[60%]">
                        <p className=" text-base leading-relaxed font-[400] text-[rgb(32 32 32)] font-sans  ml-5  mt-1 bg-gray-100 p-4 rounded-xl">                   
                            {message}
                        </p>
                    </div>

                </div>
            } 

        </>
    )
}