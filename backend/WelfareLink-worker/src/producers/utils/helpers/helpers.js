export function formatDatetime(input) {
    let date = input ? new Date(input) : new Date();
  
    if (isNaN(date)) {
      date = new Date(); // fallback to now
    }
  
    return date
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");
  }
  