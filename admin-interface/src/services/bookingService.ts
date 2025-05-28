import axiosInstance from '../utils/axios';
import { ApiResponse, MovieShowtimesResponse, ShowtimeDetail, BranchWithShowtimes } from '../types/showtime';

// Sử dụng đường dẫn tương đối thay vì URL tuyệt đối để proxy hoạt động
const API_URL = ''; // Tương đối với baseURL của axios

// Định nghĩa các interface dựa trên API backend
export interface Showtime {
  id: string;
  time: string;
  roomName: string;
  availableSeats: number;
  price: number;
  movieId: number;
  movieName: string;
  roomId: number;
  scheduleId: number;
}

export enum SeatStatus {
  Available = 'AVAILABLE',
  Booked = 'BOOKED',
  Selected = 'SELECTED',
  Unavailable = 'UNAVAILABLE',
}

export interface Seat {
  id: string;
  row: string;
  number: number;
  status: SeatStatus;
  price: number;
  type?: 'REGULAR' | 'VIP' | 'COUPLE' | 'SWEETBOX' | string;
}

export interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
}

export interface FoodSelection {
  itemId: string;
  quantity: number;
}

export interface BookingRequest {
  scheduleId: number;
  roomId: number;
  seatIds: string[];
  foodItems: {
    foodId: number;
    quantity: number;
  }[];
  paymentMethod: string;
}

export interface BookingResponse {
  bookingId: number;
  bookingCode: string;
  movie: {
    movieId: number;
    movieName: string;
    format: string;
    date: string;
    startTime: string;
    endTime: string;
  };
  cinema: {
    cinemaName: string;
    roomName: string;
    address: string;
  };
  seats: string[];
  totalAmount: number;
  foodItems: {
    name: string;
    quantity: number;
    price: number;
  }[];
}

// Correct endpoints based on backend controller paths
const BOOKING_ENDPOINTS = {
  CREATE: '/api/v1/payment/sepay-webhook',
  CREATE_ALT: '/api/v1/payment/bookings/create',
  SIMULATE_PAYMENT: '/api/v1/payment/simulate',
  GET_DETAILS: '/api/v1/payment',
  TEST: '/api/v1/payment/test-booking'
};

export const bookingService = {
  // Lấy danh sách suất chiếu theo phim
  getShowtimesByMovie: async (movieId: string): Promise<MovieShowtimesResponse | null> => {
    try {
      // Cập nhật URL endpoint với tiền tố /api/v1/
      const response = await axiosInstance.get<ApiResponse<MovieShowtimesResponse>>(`/api/v1/showtimes/movies/${movieId}`);
      return response.data?.result || response.data?.data || null;
    } catch (error: unknown) {
      console.error('Error fetching showtimes by movie:', error);
      
      // Nếu API lỗi, trả về mock data để ứng dụng không bị gián đoạn
      const err = error as any; // Type assertion
      if (err.response?.status === 500) {
        console.log('Sử dụng mock data cho showtimes do lỗi server');
        return {
          movieId: parseInt(movieId),
          movieName: "Movie " + movieId,
          branches: [
            {
              branchId: 1,
              branchName: "CGV Landmark 81",
              address: "Landmark 81, Vinhomes Central Park, Quận Bình Thạnh, TP HCM",
              hotline: "1900 6017",
              imageUrl: "https://www.cgv.vn/media/site/cache/3/980x415/top_banner/2023/11/cgv-imax-with-laser.jpg",
              showtimes: [
                {
                  scheduleId: 101,
                  scheduleTime: "10:00",
                  roomId: 1,
                  roomName: "Room 1",
                  roomType: "2D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                },
                {
                  scheduleId: 102,
                  scheduleTime: "13:30",
                  roomId: 2,
                  roomName: "Room 2",
                  roomType: "3D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                }
              ]
            },
            {
              branchId: 2,
              branchName: "CGV Aeon Mall Tân Phú",
              address: "30 Bờ Bao Tân Thắng, Sơn Kỳ, Quận Tân Phú, TP HCM",
              hotline: "1900 6017",
              imageUrl: "https://www.cgv.vn/media/site/cache/3/980x415/top_banner/2023/11/cgv-screenx.jpg",
              showtimes: [
                {
                  scheduleId: 201,
                  scheduleTime: "09:30",
                  roomId: 3,
                  roomName: "Room 3",
                  roomType: "2D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                },
                {
                  scheduleId: 202,
                  scheduleTime: "12:45",
                  roomId: 4,
                  roomName: "Room IMAX",
                  roomType: "IMAX",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                },
                {
                  scheduleId: 203,
                  scheduleTime: "15:30",
                  roomId: 5,
                  roomName: "Room 5",
                  roomType: "2D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                }
              ]
            },
            {
              branchId: 3,
              branchName: "CGV Sư Vạn Hạnh",
              address: "19 Nguyễn Văn Cừ, phường 4, Quận 5, TP HCM", 
              hotline: "1900 6017",
              imageUrl: "https://www.cgv.vn/media/site/cache/3/980x415/top_banner/2023/12/4dx-banner-cgv.jpg",
              showtimes: [
                {
                  scheduleId: 301,
                  scheduleTime: "11:15",
                  roomId: 6,
                  roomName: "Room 6",
                  roomType: "2D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                },
                {
                  scheduleId: 302,
                  scheduleTime: "14:30",
                  roomId: 7,
                  roomName: "Room 7 (4DX)",
                  roomType: "4DX",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                },
                {
                  scheduleId: 303,
                  scheduleTime: "17:30",
                  roomId: 8,
                  roomName: "Room 8",
                  roomType: "2D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                }
              ]
            },
            {
              branchId: 4,
              branchName: "Beta Cinemas Thủ Đức",
              address: "216 Võ Văn Ngân, Phường Bình Thọ, Quận Thủ Đức, TP HCM",
              hotline: "1900 2099",
              imageUrl: "https://betacinemas.vn/Assets/Images/beta-thu-duc.png",
              showtimes: [
                {
                  scheduleId: 401,
                  scheduleTime: "10:30",
                  roomId: 9,
                  roomName: "Room A",
                  roomType: "2D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                },
                {
                  scheduleId: 402,
                  scheduleTime: "13:45",
                  roomId: 10,
                  roomName: "Room B",
                  roomType: "2D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                },
                {
                  scheduleId: 403,
                  scheduleTime: "16:50",
                  roomId: 11,
                  roomName: "Room C (Sweet Box)",
                  roomType: "SWEETBOX",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                }
              ]
            },
            {
              branchId: 5,
              branchName: "Lotte Cinema Cantavil",
              address: "Lotte Cinema Cantavil, Tầng 7 Cantavil Premier, Quận 2, TP HCM",
              hotline: "028 3620 9830",
              imageUrl: "https://lottecinemavn.com/LCHS/Image/Thumnail/th00000000.png",
              showtimes: [
                {
                  scheduleId: 501,
                  scheduleTime: "09:15",
                  roomId: 12,
                  roomName: "Cinema 1",
                  roomType: "2D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                },
                {
                  scheduleId: 502,
                  scheduleTime: "12:00",
                  roomId: 13,
                  roomName: "Cinema 2",
                  roomType: "2D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                },
                {
                  scheduleId: 503,
                  scheduleTime: "15:15",
                  roomId: 14,
                  roomName: "Cinema 3 (Lotte Smartbox)",
                  roomType: "SMARTBOX",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                },
                {
                  scheduleId: 504,
                  scheduleTime: "18:30",
                  roomId: 15,
                  roomName: "Cinema 4",
                  roomType: "2D",
                  status: "AVAILABLE",
                  date: new Date().toISOString().split('T')[0]
                }
              ]
            }
          ]
        };
      }
      
      throw error;
    }
  },

  // Lấy danh sách suất chiếu theo phim VÀ RẠP
  getShowtimesByMovieAndCinema: async (movieId: string, cinemaId: string) => {
    const today = new Date().toISOString().split('T')[0];
    try {
      const response = await axiosInstance.get(`${API_URL}/api/v1/showtime/${movieId}/filter`, {
        params: {
          date: today,
          cinemaId: cinemaId
        }
      });
      
      // Handle possible response structures
      if (response.data?.result) {
        return response.data.result;
      } else if (Array.isArray(response.data)) {
        return { data: response.data };
      } else if (response.data?.data) {
        return response.data;
      }
      
      return { data: [] };
    } catch (error) {
      console.error('Error fetching filtered showtimes:', error);
      return { data: [] };
    }
  },

  // Lấy danh sách tất cả suất chiếu có sẵn
  getAllShowtimes: async () => {
    const today = new Date().toISOString().split('T')[0];
    try {
      const response = await axiosInstance.get(`${API_URL}/api/v1/showtime/1/by-date`, {
        params: { date: today }
      });
      
      if (response.data?.result) {
        return response.data.result;
      } else if (Array.isArray(response.data)) {
        return { data: response.data };
      } else if (response.data?.data) {
        return response.data;
      }
      return { data: [] };
    } catch (error) {
      console.error('Error fetching all showtimes:', error);
      return { data: [] };
    }
  },

  // Lấy sơ đồ ghế cho một suất chiếu
  getSeatLayout: async (scheduleId: number, roomId: number): Promise<ApiResponse<Seat[]> | null> => {
    try {
      // Gọi API tới endpoint mới xử lý trong ShowtimeController
      // Thêm timestamp để tránh cache
      const timestamp = new Date().getTime();
      const response = await axiosInstance.get<ApiResponse<Seat[]>>(`/api/v1/showtime/seats/layout`, {
        params: {
          scheduleId,
          roomId,
          // _t: timestamp // Thêm timestamp để tránh cache
        }
      });
      
      if (!response.data) {
        throw new Error('No data received from server');
      }
      
      // Trả về dữ liệu từ server mà không sử dụng dữ liệu mẫu
      return response.data;
    } catch (error: unknown) {
      console.error('Error fetching seat layout:', error);
      
      // Không sử dụng dữ liệu mẫu nữa mà thông báo lỗi để người dùng biết
      throw error;
    }
  },

  // Lấy danh sách món ăn và đồ uống
  getFoodItems: async (): Promise<ApiResponse<FoodItem[]> | null> => {
    try {
      // Cập nhật URL endpoint với tiền tố /api/v1/
      const response = await axiosInstance.get<ApiResponse<FoodItem[]>>('/api/v1/food-items');
      return response.data || null;
    } catch (error: unknown) {
      console.error('Error fetching food items:', error);
      
      // Trả về mock food items nếu API lỗi
      const err = error as any; // Type assertion
      if (err.response?.status === 500) {
        return {
          status: 'SUCCESS',
          message: 'Successfully retrieved food items',
          data: [
            {
              id: '1',
              name: 'Popcorn (L)',
              price: 79000,
              description: 'Large size popcorn',
              imageUrl: 'https://example.com/popcorn.jpg'
            },
            {
              id: '2',
              name: 'Coca Cola (M)',
              price: 39000,
              description: 'Medium size coca cola',
              imageUrl: 'https://example.com/cola.jpg'
            },
            {
              id: '3',
              name: 'Combo 1 (Popcorn + 2 Cola)',
              price: 149000,
              description: 'Large popcorn with 2 medium cola',
              imageUrl: 'https://example.com/combo.jpg'
            }
          ]
        };
      }
      
      throw error;
    }
  },

  // Đặt vé
  createBooking: async (bookingData: BookingRequest) => {
    console.log('🔍 BOOKING DEBUG: Start createBooking with data:', bookingData);
    console.log('🔍 BOOKING DEBUG: Using endpoint:', BOOKING_ENDPOINTS.CREATE);
    
    // Sử dụng axiosInstance thay vì fetch trực tiếp
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('🔍 BOOKING DEBUG: No authentication token found!');
        throw new Error('No authentication token found');
      }
      
      console.log('🔍 BOOKING DEBUG: Sending POST request to:', BOOKING_ENDPOINTS.CREATE);
      
      try {
        const response = await axiosInstance.post(BOOKING_ENDPOINTS.CREATE, bookingData);
        
        console.log('🔍 BOOKING DEBUG: Response status:', response.status);
        console.log('🔍 BOOKING DEBUG: Response status text:', response.statusText);
        console.log('🔍 BOOKING DEBUG: Response headers:', response.headers);
        
        const responseData = response.data;
        console.log('🔍 BOOKING DEBUG: Success response data:', responseData);
        
        // Return the appropriate data structure based on the response
        if (responseData?.result) {
          console.log('🔍 BOOKING DEBUG: Returning result:', responseData.result);
          return responseData.result;
        }
        console.log('🔍 BOOKING DEBUG: Returning full response data');
        return responseData;
      } catch (error: any) {  // Type assertion for error
        console.error('🔍 BOOKING DEBUG: Primary endpoint error:', error);
        console.log('🔍 BOOKING DEBUG: Trying alternative endpoint:', BOOKING_ENDPOINTS.CREATE_ALT);
        
        // Try the alternative endpoint
        const response = await axiosInstance.post(BOOKING_ENDPOINTS.CREATE_ALT, bookingData);
        
        console.log('🔍 BOOKING DEBUG: Alternative response status:', response.status);
        
        const responseData = response.data;
        console.log('🔍 BOOKING DEBUG: Alternative success response:', responseData);
        
        if (responseData?.result) {
          return responseData.result;
        }
        return responseData;
      }
    } catch (error: any) {  // Type assertion for error
      console.error('🔍 BOOKING DEBUG: All booking attempts failed:', error);
      
      // If the error is from axios, extract the error message for better details
      if (error.response) {
        console.error('🔍 BOOKING DEBUG: Error response data:', error.response.data);
        console.error('🔍 BOOKING DEBUG: Error response status:', error.response.status);
        throw new Error(`Booking failed: ${error.response.data?.message || error.message}`);
      }
      
      throw new Error('Could not create booking. Please try again.');
    }
  },

  // Mô phỏng thanh toán (không cần tích hợp cổng thanh toán thật)
  simulatePayment: async (paymentData: any) => {
    console.log('🔍 PAYMENT DEBUG: Start simulatePayment with data:', paymentData);
    console.log('🔍 PAYMENT DEBUG: Using endpoint:', BOOKING_ENDPOINTS.SIMULATE_PAYMENT);
    
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('🔍 PAYMENT DEBUG: No authentication token found!');
        throw new Error('No authentication token found');
      }
      
      console.log('🔍 PAYMENT DEBUG: Sending POST request to:', BOOKING_ENDPOINTS.SIMULATE_PAYMENT);
      
      const response = await axiosInstance.post(BOOKING_ENDPOINTS.SIMULATE_PAYMENT, paymentData);
      
      console.log('🔍 PAYMENT DEBUG: Response status:', response.status);
      console.log('🔍 PAYMENT DEBUG: Response status text:', response.statusText);
      console.log('🔍 PAYMENT DEBUG: Response headers:', response.headers);
      
      const responseData = response.data;
      console.log('🔍 PAYMENT DEBUG: Payment simulation response:', responseData);
      
      if (responseData?.result) {
        return responseData.result;
      }
      return responseData;
    } catch (error: any) {  // Type assertion for error
      console.error('🔍 PAYMENT DEBUG: Payment simulation error:', error);
      
      // If the error is from axios, extract the error message for better details
      if (error.response) {
        console.error('🔍 PAYMENT DEBUG: Error response data:', error.response.data);
        console.error('🔍 PAYMENT DEBUG: Error response status:', error.response.status);
        throw new Error(`Payment simulation failed: ${error.response.data?.message || error.message}`);
      }
      
      throw new Error('Payment simulation failed. Please try again.');
    }
  },

  // Lấy thông tin đặt vé
  getBookingDetails: async (bookingId: string | number) => {
    try {
      const response = await axiosInstance.get(`${BOOKING_ENDPOINTS.GET_DETAILS}/${bookingId}`);
      return response.data;
    } catch (error: any) {
      console.error(`Error fetching booking details for ID ${bookingId}:`, error.message);
      throw new Error(`Could not fetch booking details: ${error.message}`);
    }
  },

  // Lấy lịch sử đặt vé của người dùng
  getUserBookings: async () => {
    try {
      const response = await axiosInstance.get(`/user/bookings`);
      console.log('🔍 BOOKING HISTORY DEBUG: Fetched user bookings:', response.data);
      return response.data?.result || response.data;
    } catch (error: any) {
      console.error('🔍 BOOKING HISTORY DEBUG: Error fetching user bookings:', error);
      if (error.response) {
        console.error('🔍 BOOKING HISTORY DEBUG: Error response:', error.response.status, error.response.data);
      }
      throw new Error(`Could not fetch booking history: ${error.message}`);
    }
  },

  // Test booking flow
  testBookingFlow: async () => {
    try {
      console.log('Testing booking flow...');
      const response = await axiosInstance.get(BOOKING_ENDPOINTS.TEST);
      console.log('Test booking response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('Error testing booking flow:', error.message);
      throw new Error(`Booking test failed: ${error.message}`);
    }
  },

  getFoodTopping: async () => {
    try {
      const response = await axiosInstance.get('/foods');
      return response.data;
    } catch (error: any) {
      console.error('Error fetching food items:', error.message);
      throw new Error(`Could not fetch food items: ${error.message}`);
    }
  }
};

export default bookingService; 