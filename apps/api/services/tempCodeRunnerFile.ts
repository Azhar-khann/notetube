function parseLLMResponse(response: string) {
  // First clean up the response
  const cleaned = response.trim();
  
  // Initialize our result object
  const result = {
      name: '',
      body: '',
      newSummary: '',
      newSubHeading: false
  };
  
  try {
      // Extract name
      const nameMatch = cleaned.match(/"name":\s*"([^"]+)"/);
      if (nameMatch) {
          result.name = nameMatch[1];
      }
      
      // Extract newSummary
      const summaryMatch = cleaned.match(/"newSummary":\s*"([^"]+)"/);
      if (summaryMatch) {
          result.newSummary = summaryMatch[1];
      }
      
      // Extract newSubHeading
      const subHeadingMatch = cleaned.match(/"newSubHeading":\s*(true|false)/);
      if (subHeadingMatch) {
          result.newSubHeading = subHeadingMatch[1] === 'true';
      }
    
      
    return result;
  } catch (error:any) {
      console.error('Error parsing LLM response:', error);
      console.error('Problematic response:', cleaned);
      throw new Error(`Failed to parse LLM response: ${error.message}`);
  }
}