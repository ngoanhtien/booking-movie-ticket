import React, { useState, useEffect, useContext } from 'react';
import { 
  Box, 
  Container, 
  Typography, 
  Alert, 
  Paper, 
  Button, 
  Grid,
  CircularProgress,
  Tooltip
} from '@mui/material';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { alpha, useTheme } from '@mui/material/styles';
import axiosInstance from '../../utils/axios';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import { SocketContext } from '../../App';
import { bookingService } from '../../services/bookingService';
import Popover from '@mui/material/Popover';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

// Định nghĩa enums và interfaces
enum SeatStatus {
  Available = 'AVAILABLE',
  Booked = 'BOOKED',
  Selected = 'SELECTED',
  Unavailable = 'UNAVAILABLE'
}

interface Seat {
  id: string;
  row: string;
  number: number;
  status: SeatStatus;
  type: 'REGULAR' | 'VIP' | 'COUPLE' | 'SWEETBOX' | 'AISLE';
  price: number;
  userId?: string | number | null;
}

interface ShowtimeInfo {
  scheduleId: number;
  roomId: number;
  roomName: string;
  branchName: string;
  movieName: string;
  scheduleTime: string;
  scheduleDate: string;
}

interface RootState {
  auth: {
    isAuthenticated: boolean;
    token: string | null;
    user: {
      id: string | number;
      email: string;
      fullName?: string;
      name?: string;
      role: string;
    } | null;
  };
}

// Add this helper at the top level, outside the component
const allowedTypes: Seat['type'][] = ['REGULAR', 'VIP', 'COUPLE', 'SWEETBOX', 'AISLE'];
function isAllowedType(type: any): type is Seat['type'] {
  return allowedTypes.includes(type);
}

// Add/restore normalization helpers at the top of the file:
const ROW_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const COL_COUNT = 12;

// Map API seat type to UI seat type
function mapApiTypeToSeatType(typeSeat: string): Seat['type'] {
  switch (typeSeat) {
    case 'VIP':
      return 'VIP';
    case 'COUPLE':
      return 'COUPLE';
    case 'SWEETBOX':
      return 'SWEETBOX';
    case 'NORMAL':
    default:
      return 'REGULAR';
  }
}

function normalizeSeatLayout(seats: Seat[]): Seat[][] {
  const rowMap: { [row: string]: Seat[] } = {};
  seats.forEach(seat => {
    if (!rowMap[seat.row]) rowMap[seat.row] = [];
    rowMap[seat.row].push(seat);
  });
  return ROW_LABELS.map(rowLabel => {
    const rowSeats = rowMap[rowLabel] || [];
    const seatArr: Seat[] = [];
    for (let i = 1; i <= COL_COUNT; i++) {
      const found = rowSeats.find(s => s.number === i);
      if (found) {
        seatArr.push(found);
      } else {
        seatArr.push({
          id: `${rowLabel}${i}-aisle`,
          row: rowLabel,
          number: i,
          status: SeatStatus.Unavailable,
          type: 'AISLE',
          price: 0,
          userId: null,
        });
      }
    }
    return seatArr;
  });
}

const SeatSelectionPage: React.FC = () => {
  const { showtimeId } = useParams<{ showtimeId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const selectedDate = location.state?.selectedDate;
  const movieId = location.state?.movieId;
  
  // Local state
  const [seatLayout, setSeatLayout] = useState<Seat[][]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showtimeInfo, setShowtimeInfo] = useState<ShowtimeInfo | null>(null);
  const [comboModalOpen, setComboModalOpen] = useState(false);
  const [selectedCombos, setSelectedCombos] = useState<{ [id: string]: number }>({});
  const [timer, setTimer] = useState<number>(600); // 10 minutes in seconds
  const [timerActive, setTimerActive] = useState(false);
  const [foodToppings, setFoodToppings] = useState<any[]>([]);
  const [foodToppingLoading, setFoodToppingLoading] = useState(false);
  const [foodToppingError, setFoodToppingError] = useState<string | null>(null);
  // Arrays to store seat IDs by status
  const [availableSeatIds, setAvailableSeatIds] = useState<string[]>([]);
  const [bookedSeatIds, setBookedSeatIds] = useState<string[]>([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [mySelectedSeatIds, setMySelectedSeatIds] = useState<string[]>([]);

  console.log('mySelectedSeatIds', mySelectedSeatIds);
  
  // Get authentication state
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  const { socket, setSocket } = useContext(SocketContext);

  // Handle back button click
  const handleBack = () => {
    // Navigate back to the movie details page if we have a movieId
    if (movieId) {
      navigate(`/movies/${movieId}`);
    } else {
      // Otherwise, go to the movies list
      navigate('/movies');
    }
  };

  // Load seat layout
  useEffect(() => {
    const fetchSeatLayout = async () => {
      if (!showtimeId) {
        setError("Không có thông tin suất chiếu");
        setLoading(false);
        return;
      }
      const roomId = location.state?.roomId;
      if (!roomId) {
        setError("Không có thông tin phòng chiếu");
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setShowtimeInfo({
          scheduleId: parseInt(showtimeId),
          roomId: roomId,
          roomName: location.state?.roomName || "Phòng chiếu",
          branchName: location.state?.branchName || "Rạp chiếu",
          movieName: location.state?.movieName || "Phim",
          scheduleTime: location.state?.scheduleTime || "",
          scheduleDate: location.state?.selectedDate || selectedDate || ""
        });
        // Call the real API
        const response = await bookingService.getSeatLayout(parseInt(showtimeId), roomId);
        const apiSeats = response?.result || response?.data || [];
        // Map API data to Seat[]
        const mappedSeats: Seat[] = apiSeats.map((seat: any) => ({
          id: seat.id,
          row: seat.rowName,
          number: parseInt(seat.columnName, 10),
          status: seat.status as SeatStatus,
          type: mapApiTypeToSeatType(seat.typeSeat),
          price: seat.price,
          userId: seat.userId ?? null,
        }));
        // Collect seat IDs by status, and track which SELECTED seats belong to the current user
        const available: string[] = [];
        const booked: string[] = [];
        const selected: string[] = [];
        const mySelected: string[] = [];
        mappedSeats.forEach(seat => {
          if (seat.status === SeatStatus.Available) available.push(seat.id);
          else if (seat.status === SeatStatus.Booked) booked.push(seat.id);
          else if (seat.status === SeatStatus.Selected) {
            selected.push(seat.id);
            if (seat.userId && user && seat.userId.toString() === user.id.toString()) {
              mySelected.push(seat.id);
            }
          }
        });
        setAvailableSeatIds(available);
        setBookedSeatIds(booked);
        setSelectedSeatIds(selected);
        setMySelectedSeatIds(mySelected);
        const layout: Seat[][] = normalizeSeatLayout(mappedSeats);
        setSeatLayout(layout);
        setLoading(false);
      } catch (err: any) {
        console.error('Error fetching seat layout:', err);
        setError(err.message || 'Lỗi khi tải thông tin ghế ngồi');
        setLoading(false);
      }
    };
    fetchSeatLayout();
  }, [showtimeId, selectedDate]);

  // On mount, restore selectedCombos từ location.state nếu có, nếu không thì từ localStorage
  useEffect(() => {
    let restoredCombos = {};
    if (location.state && location.state.selectedCombos) {
      restoredCombos = location.state.selectedCombos;
    } else {
      restoredCombos = JSON.parse(localStorage.getItem('selectedCombos') || '{}');
    }
    setSelectedCombos(restoredCombos);

    // KHÔNG CẦN selectedSeats nữa, chỉ cần khôi phục mySelectedSeatIds nếu muốn giữ trạng thái chọn ghế của user
    const savedMySeats = JSON.parse(localStorage.getItem('mySelectedSeatIds') || '[]');
    const savedTimer = parseInt(localStorage.getItem('seatTimer') || '600', 10);
    const savedActive = localStorage.getItem('seatTimerActive') === '1';
    if (savedMySeats.length > 0) {
      setMySelectedSeatIds(savedMySeats);
      setTimer(savedTimer);
      setTimerActive(savedActive);
    }
  }, []);

  // Save mySelectedSeatIds, timer, and selectedCombos to localStorage on change
  useEffect(() => {
    localStorage.setItem('mySelectedSeatIds', JSON.stringify(mySelectedSeatIds));
    localStorage.setItem('seatTimer', timer.toString());
    localStorage.setItem('seatTimerActive', timerActive ? '1' : '0');
    localStorage.setItem('selectedCombos', JSON.stringify(selectedCombos));
  }, [mySelectedSeatIds, timer, timerActive, selectedCombos]);

  // Start timer when first seat is selected, reset if all seats are cleared
  useEffect(() => {
    if (mySelectedSeatIds.length > 0 && !timerActive) {
      setTimerActive(true);
    }
    if (mySelectedSeatIds.length === 0 && timerActive) {
      setTimerActive(false);
      setTimer(600);
    }
  }, [mySelectedSeatIds, timerActive]);

  // Countdown effect
  useEffect(() => {
    if (!timerActive) return;
    if (timer === 0) {
      setSelectedSeats([]);
      setTimerActive(false);
      setTimer(600);
      toast.error('Hết thời gian giữ ghế. Vui lòng chọn lại!');
      return;
    }
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerActive, timer]);

  // Fetch food toppings when combo modal opens
  useEffect(() => {
    if (comboModalOpen) {
      setFoodToppingLoading(true);
      setFoodToppingError(null);
      // Call the real food API
      bookingService.getFoodTopping()
        .then((data) => {
          const toppings = data?.result || [];
          setFoodToppings(toppings);
        })
        .catch((err) => {
          setFoodToppingError('Không thể tải danh sách topping.');
        })
        .finally(() => {
          setFoodToppingLoading(false);
        });
    }
  }, [comboModalOpen]);

  // Listen to /topic/seats socket event and log data
  useEffect(() => {
    console.log('socket get', socket?.connected);
    if (!socket) {
      console.log('Socket is not defined');
      return;
    }
    if (!socket.connected) {
      console.log('Socket is not connected');
      return;
    }

    // Subscribe to the topic
    const subscription = socket.subscribe('/topic/seats', (message) => {
      try {
        const data = JSON.parse(message.body);
        console.log('data on /topic/seats', data);
        // Update the seat in seatLayout in real time
        console.log('seatLayout', seatLayout);
        setSeatLayout(prevLayout =>
          prevLayout.map(row =>
            row.map(seat =>
              seat.id === data.seatId
                ? {
                    ...seat,
                    status: data.status,
                    userId: data.userId,
                  }
                : seat
            )
          )
        );
        // Update selectedSeatIds and mySelectedSeatIds arrays
        setSelectedSeatIds(prev => {
          if (data.status === 'SELECTED') {
            if (!prev.includes(data.seatId)) {
              return [...prev, data.seatId];
            }
            return prev;
          } else if (data.status === 'AVAILABLE') {
            return prev.filter(id => id !== data.seatId);
          }
          return prev;
        });
        setMySelectedSeatIds(prev => {
          if (data.status === 'SELECTED' && user && data.userId && data.userId.toString() === user.id.toString()) {
            if (!prev.includes(data.seatId)) {
              return [...prev, data.seatId];
            }
            return prev;
          } else if (data.status === 'AVAILABLE') {
            return prev.filter(id => id !== data.seatId);
          }
          return prev;
        });
      } catch (err) {
        console.error('Error parsing /topic/seats message:', err, message.body);
      }
    });

    // Cleanup on unmount
    return () => {
      if (subscription && typeof subscription.unsubscribe === 'function') {
        subscription.unsubscribe();
      }
    };
  }, [socket, user, seatLayout]);

  // Handle seat selection
  const handleSeatSelection = (seat: Seat) => {
    // Nếu ghế đã BOOKED hoặc là AISLE hoặc SELECTED của người khác thì không cho chọn/bỏ chọn
    if (
      seat.status === SeatStatus.Booked ||
      seat.type === 'AISLE' ||
      (seat.status === SeatStatus.Selected && seat.userId && user && String(seat.userId) !== String(user.id))
    ) {
      return;
    }
    // Sử dụng mySelectedSeatIds thay cho selectedSeats
    setMySelectedSeatIds(prev => {
      const isSelected = prev.includes(seat.id);
      let updatedSeats;
      if (isSelected) {
        updatedSeats = prev.filter(id => id !== seat.id);
      } else {
        updatedSeats = [...prev, seat.id];
      }
      // log debug
      console.log('socket', socket, {
        seatId: seat.id,
        userId: user?.id,
        status: isSelected ? 'AVAILABLE' : 'SELECTED',
        timestamp: Date.now(),
        roomId: typeof showtimeInfo?.roomId === 'number' ? Number(showtimeInfo.roomId) : undefined,
        scheduleId: showtimeId ? Number(showtimeId) : undefined,
      });

      // Always create a new socket and client, set it in context, and send after connect
      if (user) {
        const sock = new SockJS('http://localhost:8080/api/v1/websocket');
        const client = new Client({
          webSocketFactory: () => sock,
          reconnectDelay: 5000,
          onConnect: () => {
            client.publish({
              destination: '/app/send',
              body: JSON.stringify({
                seatId: seat.id,
                userId: user.id,
                status: isSelected ? 'AVAILABLE' : 'SELECTED',
                timestamp: Date.now(),
                roomId: typeof showtimeInfo?.roomId === 'number' ? Number(showtimeInfo.roomId) : undefined,
                scheduleId: showtimeId ? Number(showtimeId) : undefined,
              }),
            });
          },
          onStompError: frame => {
            console.error('STOMP error:', frame.headers['message']);
          }
        });
        setSocket(client);
        client.activate();
      }
      return updatedSeats;
    });
  };

  // Calculate total price for my selected seats only
  const calculateMySelectedSeatsPrice = () => {
    return mySelectedSeatIds.reduce((total, seatId) => {
      for (const row of seatLayout) {
        const seat = row.find(s => s.id === seatId);
        if (seat) {
          return total + seat.price;
        }
      }
      return total;
    }, 0);
  };

  // Get seat color based on status and typeSeat
  const getSeatColors = (seat: Seat) => {
    // Nếu ghế nằm trong mySelectedSeatIds => xanh đậm green
    if (mySelectedSeatIds.includes(seat.id)) {
      return '#388e3c'; // Xanh đậm green
    }
    // Nếu ghế SELECTED của người khác: xanh nhạt green
    if (
      seat.status === SeatStatus.Selected &&
      (!seat.userId || !user || seat.userId.toString() !== user.id.toString())
    ) {
      return '#a5d6a7'; // Xanh nhạt green
    }
    if ((seat.status as string) === SeatStatus.Booked || seat.status === SeatStatus.Booked) return '#d32f2f'; // Đỏ đậm
    if (seat.status === SeatStatus.Available) {
      switch (seat.type) {
        case 'VIP':
          return '#8e24aa'; // Purple
        case 'COUPLE':
          return '#e57373'; // Red
        case 'SWEETBOX':
          return '#ff9800'; // Orange
        case 'REGULAR':
        default:
          return '#1976d2'; // Blue
      }
    }
    if (seat.type === 'AISLE') return 'transparent';
    return '#e0e0e0'; // Light gray for unavailable
  };

  const handleComboChange = (id: string, delta: number) => {
    setSelectedCombos(prev => {
      const newValue = Math.max(0, (prev[id] || 0) + delta);
      return { ...prev, [id]: newValue };
    });
  };

  // Calculate comboTotal for ComboModal rendering
  const comboTotal = Object.entries(selectedCombos).reduce(
    (sum, [id, qty]) => {
      const combo = foodToppings.find(c => String(c.id) === String(id));
      return sum + ((combo?.price || 0) * qty);
    },
    0
  );

  const handleProceedToPaymentWithCombo = async () => {
    if (mySelectedSeatIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất một ghế');
      return;
    }

    setLoading(true);
    try {
      // Calculate totals using mySelectedSeatIds
      const ticketTotal = calculateMySelectedSeatsPrice();
      const total = ticketTotal + comboTotal;

      // 1. Call payment API
      const paymentRes = await axiosInstance.post('/api/v1/payment/generate-qr', {
        paymentMethod: 'QR_SEPAY',
        amount: total,
      });
      console.log(paymentRes)
      const paymentId = paymentRes?.data?.paymentId || paymentRes?.data?.result?.paymentId;
      if (!paymentId) throw new Error('Không lấy được paymentId từ API thanh toán');

      // 2. Prepare foodItems
      const foodItems = Object.entries(selectedCombos)
        .filter(([id, qty]) => qty > 0)
        .map(([id, qty]) => ({
          foodId: isNaN(Number(id)) ? id : Number(id),
          quantity: qty,
        }));

      // 3. Call booking API
      const bookingRes = await axiosInstance.post('/bookings/create', {
        scheduleId: showtimeInfo?.scheduleId,
        roomId: showtimeInfo?.roomId,
        seatIds: mySelectedSeatIds.map(id => isNaN(Number(id)) ? id : Number(id)),
        foodItems,
        paymentId,
      });

      // 4. Navigate to confirmation page
      const seatLabels = mySelectedSeatIds.map(seatId => {
        for (const row of seatLayout) {
          const seat = row.find(s => s.id === seatId);
          if (seat) {
            return `${seat.row}${seat.number}`;
          }
        }
        return "";
      }).filter(label => label !== "");

      if (movieId) {
        navigate(`/booking-confirmation/${showtimeId}?html=${encodeURIComponent(paymentRes?.data?.result?.htmlCode)}`, {
          state: {
            selectedSeats: seatLabels,
            totalPrice: total,
            showtimeInfo,
            movieId,
            selectedCombos,
            comboTotal,
            ticketTotal,
            paymentId,
            bookingResult: bookingRes?.data,
          }
        });
      }
    } catch (err) {
      console.error('Lỗi khi thanh toán hoặc đặt vé:', err);
      const errorMsg = (err && typeof err === 'object' && 'message' in err) ? (err as any).message : String(err);
      toast.error(errorMsg || 'Lỗi khi thanh toán hoặc đặt vé');
    } finally {
      setLoading(false);
    }
  };

  // For popover
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [popoverContent, setPopoverContent] = useState<string>('');

  const ComboModal = (
    <Dialog
      open={comboModalOpen}
      onClose={() => setComboModalOpen(false)}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 4,
          boxShadow: 8,
          background: 'linear-gradient(135deg, #fff 80%, #ffe0f7 100%)',
        },
      }}
    >
      <DialogTitle
        sx={{
          fontWeight: 'bold',
          fontSize: 24,
          textAlign: 'center',
          color: '#d81b60',
          letterSpacing: 1,
          pb: 1,
        }}
      >
        Combo - Bắp nước
      </DialogTitle>
      <DialogContent sx={{ px: 3, pt: 1, pb: 2 }}>
        {/* Food Topping Section */}
        {foodToppingLoading ? (
          <Box display="flex" justifyContent="center" alignItems="center" my={2}>
            <CircularProgress />
          </Box>
        ) : foodToppingError ? (
          <Alert severity="error">{foodToppingError}</Alert>
        ) : foodToppings.length > 0 ? (
          <>
          {foodToppings.map(combo => (
          <Box
            key={combo.id}
            display="flex"
            alignItems="center"
            mb={2}
            sx={{
              background: '#fff',
              borderRadius: 3,
              boxShadow: '0 2px 8px rgba(216,27,96,0.08)',
              p: 2,
              transition: 'box-shadow 0.2s',
              '&:hover': {
                boxShadow: '0 4px 16px rgba(216,27,96,0.15)',
              },
            }}
          >
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: 2,
                overflow: 'hidden',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                mr: 2,
                flexShrink: 0,
                background: '#f8bbd0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={combo.imageUrl}
                alt={combo.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </Box>
            <Box flex={1} minWidth={0}>
              <Typography fontWeight="bold" fontSize={18} color="#ad1457" noWrap>
                {combo.name} - {combo.price.toLocaleString('vi-VN')}đ
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {combo.description}
              </Typography>
            </Box>
            <Box display="flex" alignItems="center" ml={2}>
              <IconButton
                onClick={() => handleComboChange(combo.id, -1)}
                sx={{
                  color: '#d81b60',
                  border: '1px solid #f8bbd0',
                  background: '#fff',
                  '&:hover': { background: '#fce4ec' },
                  mx: 0.5,
                }}
                size="small"
              >
                <RemoveIcon />
              </IconButton>
              <Typography
                sx={{
                  minWidth: 28,
                  textAlign: 'center',
                  fontWeight: 'bold',
                  color: '#d81b60',
                  fontSize: 18,
                  mx: 0.5,
                  borderRadius: 1,
                  background: selectedCombos[combo.id] ? '#f8bbd0' : '#f3e5f5',
                  px: 1,
                  py: 0.2,
                  boxShadow: selectedCombos[combo.id] ? '0 1px 4px #f06292' : 'none',
                  transition: 'all 0.2s',
                }}
              >
                {selectedCombos[combo.id] || 0}
              </Typography>
              <IconButton
                onClick={() => handleComboChange(combo.id, 1)}
                sx={{
                  color: '#d81b60',
                  border: '1px solid #f8bbd0',
                  background: '#fff',
                  '&:hover': { background: '#fce4ec' },
                  mx: 0.5,
                }}
                size="small"
              >
                <AddIcon />
              </IconButton>
            </Box>
          </Box>
        ))}
          </>
        ) : null}
        
      </DialogContent>
      <DialogActions
        sx={{
          justifyContent: 'space-between',
          px: 4,
          pb: 3,
          pt: 2,
          background: 'linear-gradient(90deg, #fff, #fce4ec 80%)',
          borderBottomLeftRadius: 16,
          borderBottomRightRadius: 16,
        }}
      >
        <Typography fontWeight="bold" fontSize={18} color="#ad1457">
          Tổng cộng: {comboTotal.toLocaleString('vi-VN')}đ
        </Typography>
        <Button
          variant="contained"
          sx={{
            background: 'linear-gradient(90deg, #d81b60 60%, #f06292 100%)',
            color: '#fff',
            fontWeight: 'bold',
            fontSize: 18,
            px: 4,
            py: 1.2,
            borderRadius: 3,
            boxShadow: '0 2px 8px #f06292',
            '&:hover': {
              background: 'linear-gradient(90deg, #ad1457 60%, #f06292 100%)',
            },
          }}
          onClick={() => {
            setComboModalOpen(false);
            handleProceedToPaymentWithCombo();
          }}
        >
          Tiếp tục
        </Button>
      </DialogActions>
    </Dialog>
  );


  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Back button */}
      <Button 
        startIcon={<ArrowBackIcon />}
        onClick={handleBack}
        sx={{ mb: 3 }}
      >
        Quay lại phim
      </Button>
      
      {/* Header */}
      <Box mb={4}>
        <Typography variant="h4" gutterBottom>
          Chọn Ghế Ngồi
        </Typography>
        {showtimeInfo && (
          <Box mt={1}>
            <Typography variant="h6" color="textSecondary">
              {showtimeInfo.movieName}
            </Typography>
            <Typography variant="body1">
              {showtimeInfo.branchName} | {showtimeInfo.roomName} | {showtimeInfo.scheduleTime} | {showtimeInfo.scheduleDate}
            </Typography>
          </Box>
        )}
      </Box>
      
      {/* Main content - Only show if authenticated */}
      {isAuthenticated ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Paper sx={{ p: 3, width: '100%' }}>
            {loading ? (
              <Box display="flex" justifyContent="center" p={5}>
                <CircularProgress />
              </Box>
            ) : error ? (
              <Alert severity="error">{error}</Alert>
            ) : (
              <>
                {/* Screen Line */}
                <Box 
                  sx={{ 
                    width: '80%', 
                    maxWidth: '500px',
                    height: '20px', 
                    backgroundColor: theme.palette.grey[300],
                    mb: 5, 
                    mx: 'auto',
                    textAlign: 'center', 
                    lineHeight: '20px',
                    borderRadius: '3px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                  }}
                >
                  <Typography variant="caption" color="textSecondary">MÀN HÌNH</Typography>
                </Box>
                
                {/* Timer */}
                {timerActive && (
                  <Box sx={{ mb: 2, textAlign: 'center' }}>
                    <Typography color="error" fontWeight="bold">
                      Thời gian giữ ghế: {Math.floor(timer / 60).toString().padStart(2, '0')}:{(timer % 60).toString().padStart(2, '0')}
                    </Typography>
                  </Box>
                )}
                
                {/* Seat Layout */}
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4, overflowX: 'auto' }}>
                  <Box sx={{ display: 'inline-block' }}>
                    {/* Seat number header row */}
                    {seatLayout.length > 0 && (
                      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
                        <Box sx={{ width: '20px', mr: 2 }} /> {/* Empty for row label space */}
                        {(() => {
                          // Find the max number of seats in any row
                          const maxSeats = Math.max(...seatLayout.map(row => row.length));
                          return Array.from({ length: maxSeats }).map((_, i) => (
                            <Box
                              key={i}
                              sx={{
                                width: { xs: 28, sm: 32, md: 36 },
                                height: 24,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 'bold',
                                color: theme.palette.text.secondary,
                                fontSize: '0.9rem',
                                m: 0.5,
                                background: theme.palette.grey[200],
                                borderRadius: '4px',
                              }}
                            >
                              {i + 1}
                            </Box>
                          ));
                        })()}
                      </Box>
                    )}
                    {/* Seat rows */}
                    {seatLayout.map((row, rowIndex) => (
                      <Box key={rowIndex} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <Typography
                          sx={{
                            width: 24,
                            mr: 1,
                            fontWeight: 'bold',
                            color: 'black',
                            background: 'transparent',
                            textAlign: 'center',
                          }}
                        >
                          {ROW_LABELS[rowIndex]}
                        </Typography>
                        {row.map((seat, colIdx) => {
                          // Determine seat state
                          const isBooked = bookedSeatIds.includes(seat.id);
                          const isSelectedByOther =
                            selectedSeatIds.includes(seat.id) &&
                            (!seat.userId || seat.userId.toString() !== user?.id?.toString());
                          const isAvailable = availableSeatIds.includes(seat.id);
                          const isAisle = seat.type === 'AISLE';

                          const isSelectedByMe =
                            seat.status === SeatStatus.Selected &&
                            seat.userId &&
                            user &&
                            String(seat.userId) === String(user.id);

                          // Tooltip content
                          let tooltipText: React.ReactNode = undefined;
                          if (isBooked) {
                            tooltipText = 'Ghế này đã được book';
                          } else if (isSelectedByOther) {
                            tooltipText = 'Ghế đã có người chọn';
                          } else if (!isAisle) {
                            tooltipText = (
                              <Box sx={{ whiteSpace: 'nowrap' }}>
                                <Typography fontWeight="bold">{`${seat.row}${seat.number}`}</Typography>
                                <Typography variant="caption">{`${seat.price?.toLocaleString('vi-VN')}đ`}</Typography>
                              </Box>
                            );
                          } else {
                            tooltipText = undefined;
                          }

                          // Clickable condition
                          const canSelect =
                            (!isBooked && !isSelectedByOther && !isAisle && isAvailable) ||
                            isSelectedByMe;

                          return (
                            <Tooltip
                              key={seat.id}
                              title={tooltipText}
                              placement="top"
                              arrow
                              disableHoverListener={tooltipText === undefined}
                            >
                              <Box
                                onClick={canSelect ? () => handleSeatSelection(seat) : undefined}
                                sx={{
                                  width: 36,
                                  height: 36,
                                  m: 0.5,
                                  mx: 0.5,
                                  backgroundColor: getSeatColors(seat),
                                  color: seat.type === 'AISLE' ? 'inherit' : theme.palette.getContrastText(getSeatColors(seat)),
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  borderRadius: '6px',
                                  cursor: canSelect ? 'pointer' : 'not-allowed',
                                  opacity: isBooked || isSelectedByOther ? 0.6 : 1,
                                  border: seat.type === 'AISLE' ? `1px dashed ${theme.palette.grey[400]}` : 'none',
                                  fontWeight: 'bold',
                                  fontSize: '1rem',
                                }}
                              >
                                {seat.type !== 'AISLE' ? seat.number : ''}
                              </Box>
                            </Tooltip>
                          );
                        })}
                      </Box>
                    ))}
                  </Box>
                </Box>
                
                {/* Legend */}
                <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2, p:1, backgroundColor: theme.palette.grey[100], borderRadius: 1 }}>
                  {[
                    { type: 'REGULAR', label: 'Ghế thường', status: SeatStatus.Available },
                    { type: 'VIP', label: 'Ghế VIP', status: SeatStatus.Available },
                    { type: 'COUPLE', label: 'Ghế đôi', status: SeatStatus.Available },
                    { type: 'SELECTED', label: 'Ghế đã chọn', status: SeatStatus.Selected },
                    { type: 'BOOKED', label: 'Ghế đã đặt', status: SeatStatus.Booked },
                    { type: 'UNAVAILABLE', label: 'Không khả dụng', status: SeatStatus.Unavailable },
                  ].map(item => (
                    <Box key={item.label} sx={{ display: 'flex', alignItems: 'center' }}>
                      <Box 
                        sx={{ 
                          width: 20, 
                          height: 20, 
                          backgroundColor: getSeatColors({ type: item.type as any, status: item.status } as Seat), 
                          mr: 1, 
                          borderRadius: '3px',
                          border: item.type === 'AISLE' ? `1px dashed ${theme.palette.grey[400]}` : 'none',
                        }} 
                      />
                      <Typography variant="caption">{item.label}</Typography>
                    </Box>
                  ))}
                </Box>
                
                {/* Summary and Action */}
                <Box sx={{ mt: 4, p: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} md={8}>
                      <Box>
                        <Typography variant="subtitle1" fontWeight="bold">
                          Ghế đã chọn ({mySelectedSeatIds.length}):
                        </Typography>
                        <Typography>
                          {mySelectedSeatIds.map(seatId => {
                            for (const row of seatLayout) {
                              const seat = row.find(s => s.id === seatId);
                              if (seat) {
                                return `${seat.row}${seat.number}`;
                              }
                            }
                            return "";
                          }).filter(label => label !== "").join(', ') || 'Chưa chọn ghế nào'}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: { xs: 'flex-start', md: 'flex-end' } }}>
                        <Typography variant="subtitle1" fontWeight="bold">
                          Tổng tiền:
                        </Typography>
                        <Typography variant="h6" color="primary.main" fontWeight="bold">
                          {calculateMySelectedSeatsPrice().toLocaleString('vi-VN')}đ
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={12} sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
                      <Button 
                        variant="contained" 
                        color="primary" 
                        size="large"
                        disabled={mySelectedSeatIds.length === 0}
                        onClick={() => {
                          setComboModalOpen(true)
                        }}
                        sx={{ 
                          px: 4, 
                          py: 1.5,
                          borderRadius: '8px',
                          background: theme.palette.primary.main,
                          '&:hover': {
                            background: theme.palette.primary.dark,
                          }
                        }}
                      >
                        Tiếp tục thanh toán
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              </>
            )}
          </Paper>
        </Box>
      ) : (
        <Alert severity="warning" sx={{ mt: 2 }}>
          Vui lòng đăng nhập để chọn ghế.
        </Alert>
      )}
      {ComboModal}
    </Container>
  );
};

export default SeatSelectionPage; 