interface EmptySearchResultsProps {
  searchTerm: string;
  onClearSearch: () => void;
}

export function EmptySearchResults({ searchTerm, onClearSearch }: EmptySearchResultsProps) {
  return (
    <div className="py-10 px-4 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">No search results found</h3>
      <p className="text-gray-500 mb-6">
        No results match your search term &ldquo;<span className="font-medium">{searchTerm}</span>&rdquo;.
        <br />Try searching with different keywords or clear your search.
      </p>
      <button 
        onClick={onClearSearch}
        className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
      >
        Clear Search 
      </button>
    </div>
  );
}