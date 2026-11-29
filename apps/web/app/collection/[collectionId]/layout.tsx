
import NavigationWrapper from './NavigationWrapper';

// The collection page fetches the user's data on the server: render it per request, never from cache.
export const dynamic = 'force-dynamic';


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