import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Paper, Container, FormControl, InputLabel, Select, MenuItem, TextField, Button, Dialog, DialogTitle, DialogContent, DialogActions, Grid, SelectChangeEvent, Snackbar, Alert, CircularProgress } from '@mui/material';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin, { Draggable } from '@fullcalendar/interaction';
import { useTranslation } from 'react-i18next';
import moment from 'moment-timezone';
import './calendar-style.css';
import axios from 'axios';

// Define interfaces for our data types
interface Movie {
  id: number;
  title: string;
  duration: number; // in minutes
  posterUrl: string;
}

interface Cinema {
  id: number;
  name: string;
}

interface Room {
  id: number;
  name: string;
  cinemaId: number;
  capacity: number;
}

interface ScheduleEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  movieId: number;
  cinemaId: number;
  roomId: number;
  backgroundColor?: string;
  borderColor?: string;
  extendedProps?: {
    movie?: Movie;
    room?: Room;
    price?: number;
  };
}

interface Branch {
  id: number;
  name: string;
}

const MovieScheduleCalendar: React.FC = () => {
  const { t } = useTranslation();
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [filteredRooms, setFilteredRooms] = useState<Room[]>([]);
  const [selectedCinema, setSelectedCinema] = useState<string>('');
  const [selectedMovie, setSelectedMovie] = useState<string>('');
  const [selectedRoom, setSelectedRoom] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [timeZone, setTimeZone] = useState('Asia/Ho_Chi_Minh');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [currentEvent, setCurrentEvent] = useState<ScheduleEvent | null>(null);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [price, setPrice] = useState<number>(0);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'error' as 'error' | 'success' });
  const calendarRef = useRef(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('');
  const [isLoadingMovies, setIsLoadingMovies] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<ScheduleEvent | null>(null);

  // Mock data initialization
  useEffect(() => {
    // Fetch movies from API
    const fetchMovies = async () => {
      setIsLoadingMovies(true);
      try {
        const res = await axios.get('/movie');
        // Map result.content to Movie[]
        const moviesData = (res.data.result?.content || []).map((m: any) => ({
          id: m.id,
          title: m.name,
          duration: m.duration,
          posterUrl: m.posterUrl || '',
        }));
        setMovies(moviesData);
      } catch (error) {
        setSnackbar({ open: true, message: 'Không thể tải danh sách phim', severity: 'error' });
      } finally {
        setIsLoadingMovies(false);
      }
    };
    fetchMovies();
    // Fetch cinemas from API using axios
    const fetchCinemas = async () => {
      try {
        const res = await axios.get('/cinema/active');
        // Map result (array of cinema objects) to Cinema[]
        const cinemasData = (res.data.result || []).map((c: any) => ({ id: c.id, name: c.name }));
        setCinemas(cinemasData);
      } catch (error) {
        setSnackbar({ open: true, message: 'Không thể tải danh sách rạp', severity: 'error' });
      }
    };
    fetchCinemas();
  }, []);

  // Filter rooms based on selected cinema
  useEffect(() => {
    if (selectedCinema) {
      const cinemaId = Number(selectedCinema);
      const filtered = rooms.filter(room => room.cinemaId === cinemaId);
      setFilteredRooms(filtered);
    } else {
      setFilteredRooms([]);
    }
    setSelectedRoom('');
  }, [selectedCinema, rooms]);

  // Handle cinema selection
  const handleCinemaChange = async (event: SelectChangeEvent) => {
    setSelectedCinema(event.target.value);
    setSelectedBranch('');
    // Call API to get branches for selected cinema
    try {
      const res = await axios.get(`/branch/active/${event.target.value}`);
      const branchesData = (res.data.result || []).map((branch: any) => ({
        id: branch.id,
        name: branch.name,
        // add other fields if needed
      }));
      setBranches(branchesData);
    } catch (error) {
      setBranches([]);
      setSnackbar({ open: true, message: 'Không thể tải danh sách cụm rạp', severity: 'error' });
    }
  };


  // Handle room selection
  const handleRoomChange = (event: SelectChangeEvent) => {
    setSelectedRoom(event.target.value);
  };

  // Handle clicking on a date to add a new event
  const handleDateClick = (arg: any) => {
    if (selectedCinema && selectedMovie && selectedRoom) {
      const clickedDate = moment.tz(arg.date, timeZone).format('YYYY-MM-DD');
      setSelectedDate(clickedDate);
      const selectedMovieObj = movies.find(m => m.id === Number(selectedMovie));
      if (selectedMovieObj) {
        const now = moment.tz(arg.date, timeZone);
        const minutes = Math.ceil(now.minutes() / 30) * 30;
        now.minutes(minutes % 60);
        now.hours(now.hours() + Math.floor(minutes / 60));
        const startTimeStr = now.format('HH:mm');
        const endTimeStr = now.add(selectedMovieObj.duration, 'minutes').format('HH:mm');
        setStartTime(startTimeStr);
        setEndTime(endTimeStr);
        setCurrentEvent({
          id: `new-${Date.now()}`,
          title: `${selectedMovieObj.title}`,
          start: moment.tz(`${clickedDate}T${startTimeStr}:00`, timeZone).format(),
          end: moment.tz(`${clickedDate}T${endTimeStr}:00`, timeZone).format(),
          movieId: Number(selectedMovie),
          cinemaId: Number(selectedCinema),
          roomId: Number(selectedRoom),
          backgroundColor: getRandomColor(),
          borderColor: getRandomColor(true)
        });
        setDialogOpen(true);
      }
    } else {
      alert(t('schedule.selectCinemaMovieRoom'));
    }
  };

  // Handle clicking on an existing event to edit
  const handleEventClick = (arg: any) => {
    const eventData = arg.event;
    setEventToDelete({
      id: eventData.id,
      title: eventData.title,
      start: eventData.startStr,
      end: eventData.endStr,
      movieId: eventData.extendedProps.movieId,
      cinemaId: eventData.extendedProps.cinemaId,
      roomId: eventData.extendedProps.roomId,
    });
    setDeleteDialogOpen(true);
  };

  // Generate random color for events
  const getRandomColor = (darker = false) => {
    const colors = [
      '#3788d8', '#38B000', '#FF4D6D', '#9D4EDD', '#F9C74F', 
      '#F08700', '#4CC9F0', '#F72585', '#4361EE', '#7209B7'
    ];
    const darkerColors = [
      '#2C6FC9', '#2D8B00', '#C53B54', '#7B3EB0', '#C6A03F', 
      '#BF6B00', '#3CA0C0', '#C51D6A', '#3651BE', '#5B0793'
    ];
    
    const randomIndex = Math.floor(Math.random() * colors.length);
    return darker ? darkerColors[randomIndex] : colors[randomIndex];
  };

  // Handle selecting a time range (drag to select)
  const handleSelect = (arg: any) => {
    if (selectedCinema && selectedMovie && selectedRoom) {
      const start = moment.tz(arg.start, timeZone);
      const end = moment.tz(arg.end, timeZone);
      setSelectedDate(start.format('YYYY-MM-DD'));
      setStartTime(start.format('HH:mm'));
      setEndTime(end.format('HH:mm'));
      setCurrentEvent({
        id: `new-${Date.now()}`,
        title: movies.find(m => m.id === Number(selectedMovie))?.title || '',
        start: start.format(),
        end: end.format(),
        movieId: Number(selectedMovie),
        cinemaId: Number(selectedCinema),
        roomId: Number(selectedRoom),
        backgroundColor: getRandomColor(),
        borderColor: getRandomColor(true)
      });
      setDialogOpen(true);
    } else {
      alert(t('schedule.selectCinemaMovieRoom'));
    }
  };

  // Khi mở dialog, luôn set lại startTime, endTime, selectedDate từ currentEvent nếu có
  useEffect(() => {
    if (dialogOpen && currentEvent) {
      const start = moment.tz(currentEvent.start, timeZone);
      const end = moment.tz(currentEvent.end, timeZone);
      setSelectedDate(start.format('YYYY-MM-DD'));
      setStartTime(start.format('HH:mm'));
      setEndTime(end.format('HH:mm'));
    }
  }, [dialogOpen, currentEvent, timeZone]);

  React.useEffect(() => {
    let draggableEl = document.getElementById('external-events');
    if (draggableEl) {
      new Draggable(draggableEl, {
        itemSelector: '.fc-event',
        eventData: function (eventEl) {
          return {
            title: eventEl.innerText.trim(),
          };
        },
      });
    }
  }, []);

  // Handle branch selection
  const handleBranchChange = async (event: SelectChangeEvent) => {
    setSelectedBranch(event.target.value);
    setSelectedRoom('');
    try {
      const res = await axios.get(`/room/active/${event.target.value}`);
      // Map result (array of room objects) to Room[]
      const roomsData = (res.data.result || []).map((r: any) => ({
        id: r.id,
        name: r.name,
      }));
      setRooms(roomsData);
      setFilteredRooms(roomsData);
    } catch (error) {
      setRooms([]);
      setFilteredRooms([]);
      setSnackbar({ open: true, message: 'Không thể tải danh sách phòng chiếu', severity: 'error' });
    }
  };

  // Handle drop event from external
  const handleEventReceive = async (info: any): Promise<void> => {
    // Validate: must select cinema, branch, room
    if (!selectedCinema || !selectedBranch || !selectedRoom) {
      info.revert();
      setSnackbar({ open: true, message: 'Vui lòng chọn đủ rạp, cụm rạp và phòng chiếu trước khi kéo phim vào lịch.', severity: 'error' });
      return;
    }
    // info.event contains the new event
    // If no end, treat as 1 hour event
    const newStart = new Date(info.event.startStr).getTime();
    let newEnd = newStart;
    if (info.event.end) {
      newEnd = new Date(info.event.endStr).getTime();
    } else {
      newEnd = newStart + 60 * 60 * 1000; // 1 hour duration
    }
    // Check for any time overlap (bất kỳ sự kiện nào)
    const overlap = events.some(e => {
      const existingStart = new Date(e.start).getTime();
      let existingEnd = existingStart;
      if (e.end) {
        existingEnd = new Date(e.end).getTime();
      } else {
        existingEnd = existingStart + 60 * 60 * 1000; // 1 hour duration
      }
      return (newStart < existingEnd && newEnd > existingStart);
    });
    if (overlap) {
      info.revert();
      setSnackbar({ open: true, message: 'Khung giờ này đã có phim, vui lòng chọn giờ khác', severity: 'error' });
      return;
    }
    // Add roomId, movieId, cinemaId if needed
    info.event.setExtendedProp('roomId', selectedRoom);
    info.event.setExtendedProp('cinemaId', selectedCinema);
    info.event.setExtendedProp('movieId', selectedMovie);
    // Lấy startTime (giờ:phút:giây) từ info.event.startStr
    const startTime = moment(info.event.startStr).format('HH:mm:ss');
    // Gọi API tạo showtime
    const accessToken = localStorage.getItem('accessToken');
    try {
      await axios.post('/api/v1/showtime', {
        movieId: Number(selectedMovie),
        roomId: Number(selectedRoom),
        startTime: startTime,
      }, {
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {})
        }
      });
      setEvents((prevEvents: ScheduleEvent[]) => ([...prevEvents, {
        id: info.event.id,
        title: info.event.title,
        start: info.event.startStr,
        end: info.event.endStr,
        movieId: Number(selectedMovie),
        cinemaId: Number(selectedCinema),
        roomId: Number(selectedRoom),
      }]));
    } catch (error) {
      info.revert();
      setSnackbar({ open: true, message: 'Tạo lịch chiếu thất bại', severity: 'error' });
    }
  };

  return (
    <Container>
      <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
        <Typography variant="h5" sx={{ mb: 2 }}>{t('schedule.movieScheduleManagement')}</Typography>
        
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel id="cinema-select-label">{t('schedule.cinema')}</InputLabel>
              <Select
                labelId="cinema-select-label"
                value={selectedCinema}
                onChange={handleCinemaChange}
                label={t('schedule.cinema')}
              >
                {cinemas.map(cinema => (
                  <MenuItem key={cinema.id} value={cinema.id.toString()}>{cinema.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel id="branch-select-label">Cụm rạp</InputLabel>
              <Select
                labelId="branch-select-label"
                value={selectedBranch}
                onChange={handleBranchChange}
                label="Cụm rạp"
                disabled={!selectedCinema}
              >
                {branches.map(branch => (
                  <MenuItem key={branch.id} value={branch.id.toString()}>{branch.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <FormControl fullWidth>
              <InputLabel id="room-select-label">{t('schedule.room')}</InputLabel>
              <Select
                labelId="room-select-label"
                value={selectedRoom}
                onChange={handleRoomChange}
                label={t('schedule.room')}
                disabled={!selectedCinema}
              >
                {rooms.map(room => (
                  <MenuItem key={room.id} value={room.id.toString()}>{room.name} ({room.capacity} {t('schedule.seats')})</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
        
        <Box sx={{ height: 'calc(100vh - 300px)', minHeight: '500px' }}>
          <div className="calendar-wrapper">
            <div id="external-events">
              <p><strong>Phim</strong></p>
              {isLoadingMovies ? (
                <Box display="flex" justifyContent="center" alignItems="center" height="60vh">
                  <CircularProgress color="primary" />
                </Box>
              ) : (
                movies.map(movie => (
                  <div className="movie-card fc-event" key={movie.id}>
                    {movie.posterUrl && (
                      <img className="movie-poster" src={movie.posterUrl} alt={movie.title} />
                    )}
                    <div className="movie-info">
                      <div className="movie-title">{movie.title}</div>
                      <div className="movie-duration">{movie.duration} phút</div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="calendar-container">
              <FullCalendar
                plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                initialView="timeGridWeek"
                headerToolbar={{
                  left: 'prev,next today',
                  center: 'title',
                  right: 'dayGridMonth,timeGridWeek,timeGridDay'
                }}
                timeZone={timeZone}
                events={events}
                editable={true}
                selectable={true}
                selectMirror={true}
                dayMaxEvents={true}
                allDaySlot={false}
                slotMinTime="08:00:00"
                slotMaxTime="24:00:00"
                slotDuration="00:30:00"
                dateClick={handleDateClick}
                eventClick={handleEventClick}
                select={handleSelect}
                eventTimeFormat={{
                  hour: '2-digit',
                  minute: '2-digit',
                  meridiem: false,
                  hour12: false
                }}
                ref={calendarRef}
                eventReceive={handleEventReceive}
              />
            </div>
          </div>
        </Box>
      </Paper>
      
      {deleteDialogOpen && (
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>Xác nhận xóa lịch chiếu</DialogTitle>
          <DialogContent>
            <Typography>Bạn có chắc muốn xóa lịch chiếu <b>{eventToDelete?.title}</b>?</Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)}>{t('schedule.cancel')}</Button>
            <Button
              onClick={() => {
                if (eventToDelete) {
                  setEvents(events.filter(e => e.id !== eventToDelete.id));
                }
                setDeleteDialogOpen(false);
                setEventToDelete(null);
              }}
              color="error"
              variant="contained"
            >
              {t('schedule.delete')}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default MovieScheduleCalendar; 