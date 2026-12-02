
import NavigationWrapper from './NavigationWrapper';

// The collection page fetches the user's data on the server: render it per request, never from cache.
export const dynamic = 'force-dynamic';
// ...and never serve those fetches from Next's data cache: without an Authorization header
// it would keep the first response for a year, so stats and lists would never update.
export const fetchCache = 'force-no-store';
// This covers a full page load only: navigating inside the app renders just the page, without
// this layout's settings, so each fetch a server component makes also sets cache: 'no-store'.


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