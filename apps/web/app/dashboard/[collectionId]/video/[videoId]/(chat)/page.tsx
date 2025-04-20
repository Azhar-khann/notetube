import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/app/external/components/resizable"
import { VideoKeypointsWrapper } from "./videoKeypointsWrapper"
import { MessageChatWrapper } from "./messageChatWrapper"



export default function Chat(){

    return (
        <div className="h-[91vh]"> 
            <div className="h-full px-3 pt-2">
                <ResizablePanelGroup direction="horizontal"className="w-full  border-dashed border-gray-400 rounded-lg ">
                    
                    <ResizablePanel defaultSize={44} className="hidden lg:block">
                        <ResizablePanelGroup direction="vertical">

                            <VideoKeypointsWrapper/>

                        </ResizablePanelGroup>

                    </ResizablePanel>

                    
                    <ResizableHandle withHandle  style={{ height:'', width:'2px' }} className="resizable-handle-custom"/>

                    <ResizablePanel defaultSize={56} className="m-3  bg-white border rounded-lg border-gray-300 shadow-sm ">
                        <div className="flex w-full h-full relative ">
                            <MessageChatWrapper/>
                        </div>
                    </ResizablePanel>
                    
                </ResizablePanelGroup>

            </div>
        </div>  
    )
}

