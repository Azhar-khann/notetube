
import NavigationWrapper from './NavigationWrapper';


export default function CollectionLayout({
  children,
}: {
  children: React.ReactNode;
  params: { collectionId: string };
}) {
  

  return (
    <div className='bg-[#f9f5ed73] '>
      <NavigationWrapper>
      {children}
    </NavigationWrapper>
    </div>
    
  );
}