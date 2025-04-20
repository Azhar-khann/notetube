
import Nav from "./nav";
import { Toaster } from "@/app/external/components/toaster";



export default async function Layout({ children}: { children: React.ReactNode } ) {

   
    return (

        <>
            <Nav />

            <div className="w-full mt-2">
                <div className=" w-full  bg-[linear-gradient(to_right,#c3c3c312_1px,transparent_1px),linear-gradient(to_bottom,#c3c3c312_1px,transparent_1px)] bg-[size:7px_7px]  ">

                    {children}                   
                   
                </div>
            </div>

            <Toaster/>

        </>
        
       
    );
}
