// ─────────────────────────────────────────────────────────────
// Country dataset: capital coords for weather + cuisine mapping
// ─────────────────────────────────────────────────────────────

export interface CountryInfo {
  code: string;
  name: string;
  flag: string;
  city: string;        // default major city
  lat: number;
  lon: number;
  cuisine: string;     // primary cuisine cluster
  climate: 'tropical' | 'arid' | 'temperate' | 'continental' | 'mediterranean';
}

export const COUNTRIES: CountryInfo[] = [
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', city: 'Dubai', lat: 25.20, lon: 55.27, cuisine: 'middle_eastern', climate: 'arid' },
  { code: 'US', name: 'United States', flag: '🇺🇸', city: 'New York', lat: 40.71, lon: -74.01, cuisine: 'western', climate: 'temperate' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', city: 'Toronto', lat: 43.65, lon: -79.38, cuisine: 'western', climate: 'continental' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽', city: 'Mexico City', lat: 19.43, lon: -99.13, cuisine: 'latin_american', climate: 'temperate' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷', city: 'São Paulo', lat: -23.55, lon: -46.63, cuisine: 'latin_american', climate: 'tropical' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷', city: 'Buenos Aires', lat: -34.60, lon: -58.38, cuisine: 'latin_american', climate: 'temperate' },
  { code: 'CO', name: 'Colombia', flag: '🇨🇴', city: 'Bogotá', lat: 4.71, lon: -74.07, cuisine: 'latin_american', climate: 'tropical' },
  { code: 'PE', name: 'Peru', flag: '🇵🇪', city: 'Lima', lat: -12.05, lon: -77.04, cuisine: 'latin_american', climate: 'temperate' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', city: 'London', lat: 51.51, lon: -0.13, cuisine: 'western', climate: 'temperate' },
  { code: 'IE', name: 'Ireland', flag: '🇮🇪', city: 'Dublin', lat: 53.35, lon: -6.26, cuisine: 'western', climate: 'temperate' },
  { code: 'FR', name: 'France', flag: '🇫🇷', city: 'Paris', lat: 48.86, lon: 2.35, cuisine: 'mediterranean', climate: 'temperate' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', city: 'Berlin', lat: 52.52, lon: 13.40, cuisine: 'western', climate: 'temperate' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸', city: 'Madrid', lat: 40.42, lon: -3.70, cuisine: 'mediterranean', climate: 'mediterranean' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹', city: 'Rome', lat: 41.90, lon: 12.50, cuisine: 'mediterranean', climate: 'mediterranean' },
  { code: 'GR', name: 'Greece', flag: '🇬🇷', city: 'Athens', lat: 37.98, lon: 23.73, cuisine: 'mediterranean', climate: 'mediterranean' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱', city: 'Amsterdam', lat: 52.37, lon: 4.90, cuisine: 'western', climate: 'temperate' },
  { code: 'SE', name: 'Sweden', flag: '🇸🇪', city: 'Stockholm', lat: 59.33, lon: 18.07, cuisine: 'western', climate: 'continental' },
  { code: 'PL', name: 'Poland', flag: '🇵🇱', city: 'Warsaw', lat: 52.23, lon: 21.01, cuisine: 'western', climate: 'continental' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹', city: 'Lisbon', lat: 38.72, lon: -9.14, cuisine: 'mediterranean', climate: 'mediterranean' },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷', city: 'Istanbul', lat: 41.01, lon: 28.98, cuisine: 'middle_eastern', climate: 'mediterranean' },
  { code: 'RU', name: 'Russia', flag: '🇷🇺', city: 'Moscow', lat: 55.76, lon: 37.62, cuisine: 'western', climate: 'continental' },
  { code: 'AE', name: 'UAE', flag: '🇦🇪', city: 'Dubai', lat: 25.20, lon: 55.27, cuisine: 'middle_eastern', climate: 'arid' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', city: 'Riyadh', lat: 24.71, lon: 46.68, cuisine: 'middle_eastern', climate: 'arid' },
  { code: 'EG', name: 'Egypt', flag: '🇪🇬', city: 'Cairo', lat: 30.04, lon: 31.24, cuisine: 'middle_eastern', climate: 'arid' },
  { code: 'MA', name: 'Morocco', flag: '🇲🇦', city: 'Casablanca', lat: 33.57, lon: -7.59, cuisine: 'african', climate: 'mediterranean' },
  { code: 'NG', name: 'Nigeria', flag: '🇳🇬', city: 'Lagos', lat: 6.52, lon: 3.38, cuisine: 'african', climate: 'tropical' },
  { code: 'KE', name: 'Kenya', flag: '🇰🇪', city: 'Nairobi', lat: -1.29, lon: 36.82, cuisine: 'african', climate: 'temperate' },
  { code: 'ET', name: 'Ethiopia', flag: '🇪🇹', city: 'Addis Ababa', lat: 9.03, lon: 38.74, cuisine: 'african', climate: 'temperate' },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦', city: 'Cape Town', lat: -33.92, lon: 18.42, cuisine: 'african', climate: 'mediterranean' },
  { code: 'GH', name: 'Ghana', flag: '🇬🇭', city: 'Accra', lat: 5.60, lon: -0.19, cuisine: 'african', climate: 'tropical' },
  { code: 'IN', name: 'India', flag: '🇮🇳', city: 'New Delhi', lat: 28.61, lon: 77.21, cuisine: 'indian', climate: 'tropical' },
  { code: 'LK', name: 'Sri Lanka', flag: '🇱🇰', city: 'Colombo', lat: 6.93, lon: 79.86, cuisine: 'indian', climate: 'tropical' },
  { code: 'PK', name: 'Pakistan', flag: '🇵🇰', city: 'Karachi', lat: 24.86, lon: 67.01, cuisine: 'indian', climate: 'arid' },
  { code: 'BD', name: 'Bangladesh', flag: '🇧🇩', city: 'Dhaka', lat: 23.81, lon: 90.41, cuisine: 'indian', climate: 'tropical' },
  { code: 'CN', name: 'China', flag: '🇨🇳', city: 'Shanghai', lat: 31.23, lon: 121.47, cuisine: 'asian', climate: 'temperate' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', city: 'Tokyo', lat: 35.68, lon: 139.69, cuisine: 'asian', climate: 'temperate' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷', city: 'Seoul', lat: 37.57, lon: 126.98, cuisine: 'asian', climate: 'temperate' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳', city: 'Ho Chi Minh City', lat: 10.82, lon: 106.63, cuisine: 'asian', climate: 'tropical' },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭', city: 'Bangkok', lat: 13.76, lon: 100.50, cuisine: 'asian', climate: 'tropical' },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭', city: 'Manila', lat: 14.60, lon: 120.98, cuisine: 'asian', climate: 'tropical' },
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩', city: 'Jakarta', lat: -6.21, lon: 106.85, cuisine: 'asian', climate: 'tropical' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾', city: 'Kuala Lumpur', lat: 3.14, lon: 101.69, cuisine: 'asian', climate: 'tropical' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬', city: 'Singapore', lat: 1.35, lon: 103.82, cuisine: 'asian', climate: 'tropical' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', city: 'Sydney', lat: -33.87, lon: 151.21, cuisine: 'western', climate: 'temperate' },
  { code: 'NZ', name: 'New Zealand', flag: '🇳🇿', city: 'Auckland', lat: -36.85, lon: 174.76, cuisine: 'western', climate: 'temperate' },
  { code: 'IL', name: 'Israel', flag: '🇮🇱', city: 'Tel Aviv', lat: 32.09, lon: 34.78, cuisine: 'middle_eastern', climate: 'mediterranean' },
  { code: 'LB', name: 'Lebanon', flag: '🇱🇧', city: 'Beirut', lat: 33.89, lon: 35.50, cuisine: 'middle_eastern', climate: 'mediterranean' },
  { code: 'IR', name: 'Iran', flag: '🇮🇷', city: 'Tehran', lat: 35.69, lon: 51.39, cuisine: 'middle_eastern', climate: 'arid' },
];

export function findCountry(name: string): CountryInfo | undefined {
  return COUNTRIES.find((c) => c.name === name);
}

export const ALLERGENS = [
  { id: 'nuts', label: 'Tree nuts / peanuts', icon: '🥜' },
  { id: 'dairy', label: 'Dairy / lactose', icon: '🥛' },
  { id: 'gluten', label: 'Gluten / wheat', icon: '🌾' },
  { id: 'shellfish', label: 'Shellfish', icon: '🦐' },
  { id: 'fish', label: 'Fish', icon: '🐟' },
  { id: 'soy', label: 'Soy', icon: '🫘' },
  { id: 'egg', label: 'Eggs', icon: '🥚' },
  { id: 'sesame', label: 'Sesame', icon: '🌰' },
] as const;
