// Authentication service for API integration
const API_URL = 'https://ilawinn.onrender.com/api/auth';
//const API_URL = 'http://localhost/api/auth';

// Types
interface LoginCredentials {
  email: string;
  password: string;
}

interface SignupData {
  username: string;
  email: string;
  password: string;
  // Optional fields
  image?: string;
  gender?: string;
  date_of_birth?: string;
  phone_number?: string;
  country?: string;
  address?: string;
  postal_code?: string;
  city?: string;
}

interface AuthResponse {
  access_token: string;
  refresh_token: string;
}

// Login function
export const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
  try {
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(credentials)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Login failed');
    }

    // ✅ Correct path to tokens
    const accessToken = data.tokens?.access_token;
    const refreshToken = data.tokens?.refresh_token;

    if (!accessToken) {
      throw new Error("No access token returned from API");
    }

    // ✅ Save to localStorage
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);


    return data;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};



// Signup function
export const signup = async (userData: SignupData): Promise<AuthResponse> => {
  try {
    console.log('Signup data:', userData);
    
    // Format the data according to API requirements
    const formattedData = {
      username: userData.username,
      email: userData.email,
      password: userData.password,
      gender: userData.gender || "",
      date_of_birth: userData.date_of_birth || "",
      phone_number: userData.phone_number || "",
      country: userData.country || "",
      address: userData.address || "",
      postal_code: userData.postal_code || "",
      city: userData.city || ""
    };
    
    console.log('Formatted data being sent to API:', formattedData);
    
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(formattedData)
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Server error response:', errorData);
      throw new Error(errorData.message || `Signup failed with status: ${response.status}`);
    }
    
    const data = await response.json();

    // Store tokens in localStorage if they are returned from signup
    if (data.access_token) {
      localStorage.setItem('access_token', data.access_token);
    }
    if (data.refresh_token) {
      localStorage.setItem('refresh_token', data.refresh_token);
    }
    
    return data;
  } catch (error) {
    console.error('Signup error:', error);
    throw error;
  }
};

// Refresh token function
export const refreshToken = async (): Promise<AuthResponse> => {
  try {
    const refreshToken = localStorage.getItem('refresh_token');
    
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }
    
    const response = await fetch(`${API_URL}/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Fields': refreshToken
      }
    });

    if (!response.ok) {
      throw new Error('Token refresh failed');
    }

    const data = await response.json();
    // Update tokens in localStorage
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);
    
    return data;
  } catch (error) {
    console.error('Token refresh error:', error);
    throw error;
  }
};

// Logout function
export const logout = (): void => {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
};

// Check if user is authenticated
export const isAuthenticated = (): boolean => {
  return !!localStorage.getItem('access_token');
};

// Get access token
export const getAccessToken = (): string | null => {
  return localStorage.getItem('access_token');
};

// Get token (alias for getAccessToken for compatibility)
export const getToken = (): string | null => {
  return localStorage.getItem('access_token');
};