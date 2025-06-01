import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Paper,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Chip,
  Tooltip,
  Tab,
  Tabs,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormLabel,
  FormGroup,
} from "@mui/material";
import { DataGrid, GridColDef, GridRenderCellParams } from "@mui/x-data-grid";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  MovieFilter as MovieIcon,
  EventSeat as SeatIcon,
  Chair as ChairIcon,
  Tv as ScreenIcon,
  CalendarMonth as CalendarIcon,
  Restore as RestoreIcon,
} from "@mui/icons-material";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

// Define the Room type
interface Room {
  id: string;
  name: string;
  theaterId: string;
  theaterName: string;
  capacity: number;
  seatRows: number;
  seatColumns: number;
  roomType: string;
  status: string;
  seatType: SeatType; // Required, not optional
}

// Define the SeatType enum
enum SeatType {
  Standard = "NORMAL",
  VIP = "VIP",
  Couple = "DOUBLE",
  Disabled = "HIDDEN",
  Broken = "BROKEN",
}

// Define the Seat type
interface Seat {
  row: number;
  column: number;
  type: SeatType;
  isActivated: boolean;
}

// Define the form values type separately from Room
interface RoomFormValues {
  id: string;
  name: string;
  theaterId: string;
  capacity: number;
  seatRows: number;
  seatColumns: number;
  roomType: string;
  status: string;
  seatType: SeatType;
}

// Initial form values
const initialFormValues: RoomFormValues = {
  id: "",
  name: "",
  theaterId: "",
  capacity: 0,
  seatRows: 8,
  seatColumns: 12,
  roomType: "",
  status: "ACTIVE",
  seatType: SeatType.Standard, // Default seat type for new seats
};

// Mock data for theaters
const mockTheaters = [
  { id: "T001", name: "CGV Vincom Center Bà Triệu" },
  { id: "T002", name: "CGV Aeon Mall Hà Đông" },
  { id: "T003", name: "Lotte Cinema Landmark 72" },
  { id: "T004", name: "BHD Star Phạm Ngọc Thạch" },
  { id: "T005", name: "Beta Cinemas Mỹ Đình" },
];

// Room types
const roomTypes = ["IMAX", "STANDARD", "THREE_D"];

// Status options
const statusOptions = [
  { value: "ACTIVE", label: "Hoạt động" },
  { value: "MAINTENANCE", label: "Bảo trì" },
  { value: "INACTIVE", label: "Không hoạt động" },
];

// Seat type options: DOUBLE, HIDDEN, VIP, NORMAL, BROKEN

const seatTypeOptions = [
  { value: SeatType.Standard, label: "Normal", color: "#2196f3" },
  { value: SeatType.VIP, label: "VIP", color: "#9c27b0" },
  { value: SeatType.Couple, label: "Double", color: "#e91e63" },
  { value: SeatType.Disabled, label: "Hidden", color: "#9e9e9e" },
  { value: SeatType.Broken, label: "Broken", color: "#FFD080" },
];

// Tab Panel component
interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`room-tabpanel-${index}`}
      aria-labelledby={`room-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 2 }}>{children}</Box>}
    </div>
  );
}

function a11yProps(index: number) {
  return {
    id: `room-tab-${index}`,
    "aria-controls": `room-tabpanel-${index}`,
  };
}

// Helper function to generate default seat layout
const generateDefaultSeatLayout = (rows: number, columns: number): Seat[][] => {
  const layout: Seat[][] = [];
  for (let i = 0; i < rows; i++) {
    const rowSeats: Seat[] = [];
    for (let j = 0; j < columns; j++) {
      rowSeats.push({
        row: i,
        column: j,
        type: SeatType.Standard,
        isActivated: true,
      });
    }
    layout.push(rowSeats);
  }
  return layout;
};

const RoomManagement: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogType, setDialogType] = useState<"add" | "edit">("add");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [tabValue, setTabValue] = useState(0);
  const [seatLayout, setSeatLayout] = useState<Seat[][]>([]);
  const [selectedSeatType, setSelectedSeatType] = useState<SeatType>(
    SeatType.Standard
  );
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error",
  });

  // Validation schema
  const validationSchema = Yup.object({
    name: Yup.string().required("Tên phòng là bắt buộc"),
    theaterId: Yup.string().required("Vui lòng chọn rạp"),
    seatRows: Yup.number()
      .required("Số hàng là bắt buộc")
      .positive("Số hàng phải là số dương")
      .max(8, "Số hàng tối đa là 8"),
    seatColumns: Yup.number()
      .required("Số cột là bắt buộc")
      .positive("Số cột phải là số dương")
      .max(12, "Số cột tối đa là 12"),
    roomType: Yup.string().required("Loại phòng là bắt buộc"),
    status: Yup.string().required("Trạng thái là bắt buộc"),
  });

  // Formik setup
  const formik = useFormik<RoomFormValues>({
    initialValues: initialFormValues,
    validationSchema: validationSchema,
    onSubmit: (values) => {
      if (dialogType === "add") {
        // Add new room
        const newRoom: Room = {
          ...values,
          id: `R${(rooms.length + 1).toString().padStart(3, "0")}`,
          theaterName:
            mockTheaters.find((theater) => theater.id === values.theaterId)
              ?.name || "",
        };
        setRooms([...rooms, newRoom]);
      } else {
        // Edit existing room
        const updatedRooms = rooms.map((room) =>
          room.id === values.id
            ? {
                ...values,
                theaterName:
                  mockTheaters.find(
                    (theater) => theater.id === values.theaterId
                  )?.name || "",
              }
            : room
        );
        setRooms(updatedRooms);
      }
      handleCloseDialog();
    },
  });

  // Update seat layout when rows or columns change
  useEffect(() => {
    if (openDialog) {
      setSeatLayout(
        generateDefaultSeatLayout(
          formik.values.seatRows || 10,
          formik.values.seatColumns || 12
        )
      );
    }
  }, [formik.values.seatRows, formik.values.seatColumns, openDialog]);

  // Handle tab change
  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // Handle opening the add dialog
  const handleAddClick = () => {
    setDialogType("add");
    formik.resetForm();
    setTabValue(0);
    setOpenDialog(true);
  };

  // Handle opening the edit dialog
  const handleEditClick = (id: string) => {
    setDialogType("edit");
    const roomToEdit: any = rooms.find((room) => room.id === id);
    console.log(roomToEdit);
    if (roomToEdit) {
      formik.setValues({
        id: roomToEdit.id || "",
        name: roomToEdit.name || "",
        theaterId: roomToEdit.branchId || "",
        capacity: roomToEdit.capacity || 0,
        seatRows: roomToEdit.seatRowNumbers || 8,
        seatColumns: roomToEdit.seatColumns || 12,
        roomType: roomToEdit.roomType || "",
        status: roomToEdit.status || "ACTIVE",
        seatType: roomToEdit.seatType || SeatType.Standard,
      });
      setSeatLayout(generateDefaultSeatLayout(
        Math.min(roomToEdit.seatRowNumbers, 8),
        Math.min(roomToEdit.seatColumns, 12)
      ));
    }
    setTabValue(0);
    setOpenDialog(true);
  };

  // Handle opening the delete confirmation dialog
  const handleDeleteClick = (id: string) => {
    setSelectedRoomId(id);
    setDeleteConfirmOpen(true);
  };

  // Handle confirming delete
  const handleConfirmDelete = () => {
    if (selectedRoomId) {
      setRooms(rooms.filter((room) => room.id !== selectedRoomId));
    }
    setDeleteConfirmOpen(false);
  };

  // Handle closing the dialog
  const handleCloseDialog = () => {
    setOpenDialog(false);
    formik.resetForm();
    setTabValue(0);
  };

  // Handle seat type change
  const handleSeatTypeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedSeatType(event.target.value as SeatType);
  };

  // Handle seat click in the layout
  const handleSeatClick = (rowIndex: number, colIndex: number) => {
    const newLayout = [...seatLayout];
    newLayout[rowIndex][colIndex].type = selectedSeatType;
    setSeatLayout(newLayout);
  };

  // Handle opening the schedule calendar
  const handleOpenSchedule = (id: string) => {
    navigate(`/admin/rooms/schedules/${id}`);
  };

  // Handle delete or restore room
  const handleDeleteOrRestoreRoom = async (id: string, isDeleted: boolean) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      if (!isDeleted) {
        await axios.delete(`/room/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setSnackbar({ open: true, message: 'Xóa phòng chiếu thành công!', severity: 'success' });
      } else {
        await axios.put(`/room/${id}`, {}, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setSnackbar({ open: true, message: 'Khôi phục phòng chiếu thành công!', severity: 'success' });
      }
      await fetchRooms();
    } catch (error) {
      setSnackbar({ open: true, message: 'Có lỗi xảy ra khi thao tác!', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Define columns for the DataGrid
  const columns: GridColDef[] = [
    { field: "id", headerName: "ID", width: 90 },
    { field: "name", headerName: "Tên phòng", flex: 1, minWidth: 180 },
    {
      field: "theaterName",
      headerName: "Rạp chiếu phim",
      flex: 1.5,
      minWidth: 250,
    },
    {
      field: "capacity",
      headerName: "Sức chứa",
      width: 130,
      renderCell: (params: GridRenderCellParams) => (
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <SeatIcon fontSize="small" sx={{ mr: 1, color: "primary.main" }} />
          {params.value}
        </Box>
      ),
    },
    {
      field: "dimensions",
      headerName: "Kích thước",
      width: 120,
      valueGetter: (params) =>
        `${params.row.seatRows || params.row.seatRowNumbers} × ${params.row.seatColumns || params.row.seatColumnNumbers}`,
    },
    {
      field: "roomType",
      headerName: "Loại phòng",
      flex: 0.8,
      minWidth: 140,
      renderCell: (params: GridRenderCellParams) => (
        <Chip
          label={params.value}
          color={
            params.value === "IMAX"
              ? "primary"
              : params.value === "VIP"
              ? "secondary"
              : params.value === "3D"
              ? "success"
              : params.value === "4D"
              ? "warning"
              : "default"
          }
          size="small"
          icon={<MovieIcon sx={{ fontSize: "16px !important" }} />}
        />
      ),
    },
    {
      field: "status",
      headerName: "Trạng thái",
      flex: 0.8,
      minWidth: 150,
      renderCell: (params: GridRenderCellParams) => {
        const status = params.value as string;
        let color: "success" | "warning" | "error" | "default" = "default";
        let label = status;

        if (status === "ACTIVE") {
          color = "success";
          label = "Hoạt động";
        } else if (status === "MAINTENANCE") {
          color = "warning";
          label = "Bảo trì";
        } else if (status === "INACTIVE") {
          color = "error";
          label = "Không hoạt động";
        }

        return <Chip label={label} color={color} size="small" />;
      },
    },
    {
      field: "actions",
      headerName: "Thao tác",
      width: 180,
      renderCell: (params: GridRenderCellParams) => {
        const isDeleted = params.row.status === 'INACTIVE';
        return (
          <Box>
            <Tooltip title="Lịch chiếu phim">
              <IconButton
                color="info"
                onClick={() => handleOpenSchedule(params.row.id)}
                size="small"
              >
                <CalendarIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Chỉnh sửa">
              <IconButton
                color="primary"
                onClick={() => handleEditClick(params.row.id)}
                size="small"
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            {isDeleted ? (
              <Tooltip title="Khôi phục">
                <IconButton
                  color="success"
                  onClick={() => handleDeleteOrRestoreRoom(params.row.id, true)}
                  size="small"
                >
                  <RestoreIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            ) : (
              <Tooltip title="Xóa">
                <IconButton
                  color="error"
                  onClick={() => handleDeleteOrRestoreRoom(params.row.id, false)}
                  size="small"
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        );
      },
    },
  ];

  // Render seat layout grid
  const renderSeatLayoutGrid = () => {
    return (
      <Box sx={{ mt: 2 }}>
        <Box sx={{ display: "flex", justifyContent: "center", mb: 2 }}>
          <Paper
            sx={{
              padding: "10px 40px",
              backgroundColor: "#f5f5f5",
              textAlign: "center",
              width: "80%",
              mb: 2,
            }}
          >
            <Typography variant="body2" color="textSecondary">
              SCREEN
            </Typography>
          </Paper>
        </Box>

        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {seatLayout.map((row, rowIndex) => (
            <Box
              key={`row-${rowIndex}`}
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                mb: 0.5,
              }}
            >
              <Typography
                sx={{
                  width: "20px",
                  textAlign: "center",
                  mr: 1,
                  fontSize: "0.8rem",
                }}
              >
                {String.fromCharCode(65 + rowIndex)}
              </Typography>

              {row.map((seat, colIndex) => {
                // Determine the seat color based on type
                const seatColor =
                  seatTypeOptions.find((option) => option.value === seat.type)
                    ?.color || "#2196f3";

                return (
                  <Box
                    key={`seat-${rowIndex}-${colIndex}`}
                    onClick={() => handleSeatClick(rowIndex, colIndex)}
                    sx={{
                      width: 25,
                      height: 25,
                      borderRadius: "4px",
                      backgroundColor: seat.isActivated
                        ? seatColor
                        : "transparent",
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      margin: "2px",
                      cursor: "pointer",
                      border: seat.isActivated ? "none" : "1px dashed #ccc",
                      "&:hover": {
                        opacity: 0.8,
                      },
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{ color: "white", fontSize: "10px" }}
                    >
                      {colIndex + 1}
                    </Typography>
                  </Box>
                );
              })}

              <Typography
                sx={{
                  width: "20px",
                  textAlign: "center",
                  ml: 1,
                  fontSize: "0.8rem",
                }}
              >
                {String.fromCharCode(65 + rowIndex)}
              </Typography>
            </Box>
          ))}
        </Box>

        <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
          <Grid
            container
            spacing={2}
            justifyContent="center"
            sx={{ maxWidth: 500 }}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
              <Grid item key={num}>
                <Typography variant="caption">{num}</Typography>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Box>
    );
  };

  // Render seat type selection
  const renderSeatTypeSelection = () => {
    return (
      <Box sx={{ mb: 2 }}>
        <FormControl component="fieldset">
          <FormLabel component="legend">Seat Type</FormLabel>
          <RadioGroup
            row
            value={selectedSeatType}
            onChange={handleSeatTypeChange}
          >
            {seatTypeOptions.map((option) => (
              <FormControlLabel
                key={option.value}
                value={option.value}
                control={
                  <Radio
                    sx={{
                      color: option.color,
                      "&.Mui-checked": {
                        color: option.color,
                      },
                    }}
                  />
                }
                label={option.label}
              />
            ))}
          </RadioGroup>
        </FormControl>
      </Box>
    );
  };

  // Fetch rooms function (move above handleUpdateRoom for scope)
  const fetchRooms = async () => {
    try {
      setLoading(true);
      const response = await axios.get("/room");
      setRooms(response.data.result.content || []);
    } catch (error) {
      setSnackbar({
        open: true,
        message: "Không thể tải danh sách phòng chiếu",
        severity: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // Helper to map seat layout to customSeats for API
  const getCustomSeatsFromLayout = (layout: Seat[][]) => {
    const maxRows = 8;
    const maxCols = 12;
    const seatTypeMap: any = {
      [SeatType.Standard]: 'NORMAL',
      [SeatType.VIP]: 'VIP',
      [SeatType.Couple]: 'DOUBLE',
      [SeatType.Disabled]: 'HIDDEN',
      [SeatType.Broken]: 'BROKEN',
    };
    const limitedLayout = layout.slice(0, maxRows).map(row => row.slice(0, maxCols));
    const customSeats = [];
    for (let i = 0; i < limitedLayout.length; i++) {
      for (let j = 0; j < limitedLayout[i].length; j++) {
        const seat = limitedLayout[i][j];
        if (seat.isActivated) {
          customSeats.push({
            row: String.fromCharCode(65 + i),
            column: (j + 1).toString(),
            typeSeat: seatTypeMap[seat.type],
          });
        }
      }
    }
    return customSeats;
  };

  // Handle 'Tạo ghế' button: validate, then switch tab and generate seat layout
  const handleCreateSeatsTab = async () => {
    // Validate form
    const valid = await formik.validateForm();
    if (Object.keys(valid).length === 0) {
      // Generate seat layout from form values
      setSeatLayout(generateDefaultSeatLayout(
        Math.min(formik.values.seatRows, 8),
        Math.min(formik.values.seatColumns, 12)
      ));
      setTabValue(1);
    } else {
      formik.setTouched({
        name: true,
        theaterId: true,
        capacity: true,
        seatRows: true,
        seatColumns: true,
        roomType: true,
        status: true,
      });
      setSnackbar({ open: true, message: 'Vui lòng nhập đủ thông tin phòng!', severity: 'error' });
    }
  };

  // Handle 'Thêm' button: call /room/roomHasSeats API
  const handleAddRoomWithSeats = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      // Build payload
      const customSeats = getCustomSeatsFromLayout(seatLayout);
      const payload = {
        name: formik.values.name,
        seatNumbers: 1,
        screenSize: 'MEDIUM', // You may want to add a field for this
        roomType: formik.values.roomType,
        seatRowNumbers: formik.values.seatRows,
        seatColumnNumbers: formik.values.seatColumns,
        aislePosition: 6, // You may want to add a field for this
        aisleWidth: 2,    // You may want to add a field for this
        aisleHeight: 1,   // You may want to add a field for this
        branchId: formik.values.theaterId,      // You may want to add a field for this
        generateSeatsCompletedRequest: {
          customSeats,
        },
      };
      console.log(payload);
      await axios.post(
        '/room/roomHasSeats',
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setSnackbar({ open: true, message: 'Thêm phòng và ghế thành công!', severity: 'success' });
      setOpenDialog(false);
      formik.resetForm();
      setTabValue(0);
    } catch (error) {
      setSnackbar({ open: true, message: 'Thêm phòng và ghế thất bại!', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Handle 'Lưu' button in edit mode: call /room (PUT) API
  const handleUpdateRoom = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const payload = {
        id: formik.values.id,
        name: formik.values.name,
        seatNumbers: 1,
        screenSize: 'MEDIUM',
        roomType: formik.values.roomType,
      };
      await axios.put(
        '/room',
        payload,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setSnackbar({ open: true, message: 'Cập nhật phòng chiếu thành công!', severity: 'success' });
      await fetchRooms();
      setOpenDialog(false);
      formik.resetForm();
      setTabValue(0);
    } catch (error) {
      setSnackbar({ open: true, message: 'Cập nhật phòng chiếu thất bại!', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 2 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          mb: 3,
          alignItems: "center",
          pb: 2,
          borderBottom: "1px solid #eee",
        }}
      >
        <Typography variant="h4" component="h1">
          Quản lý phòng chiếu
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddClick}
        >
          Thêm phòng mới
        </Button>
      </Box>

      <Paper sx={{ height: "calc(100vh - 240px)", width: "100%", p: 2 }}>
        <DataGrid
          rows={rooms}
          columns={columns}
          initialState={{
            pagination: {
              paginationModel: { page: 0, pageSize: 10 },
            },
          }}
          pageSizeOptions={[5, 10, 20]}
          density="standard"
          disableRowSelectionOnClick
          loading={loading}
          sx={{
            border: "none",
            "& .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus": {
              outline: "none",
            },
            "& .MuiDataGrid-columnHeaders": {
              backgroundColor: "#f5f5f5",
              borderBottom: "1px solid #e0e0e0",
            },
            "& .MuiDataGrid-columnHeaderTitle": {
              fontWeight: "bold",
            },
          }}
        />
      </Paper>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Add/Edit Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {dialogType === "add"
            ? "Thêm phòng chiếu mới"
            : "Chỉnh sửa phòng chiếu"}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
            <Tabs
              value={tabValue}
              onChange={handleTabChange}
              aria-label="room tabs"
              TabIndicatorProps={dialogType === 'edit' ? { style: { display: 'none' } } : {}}
            >
              <Tab label="Room Properties" {...a11yProps(0)} />
              <Tab label="Seat Layout" {...a11yProps(1)} disabled={dialogType === 'edit'} />
            </Tabs>
          </Box>

          <form onSubmit={formik.handleSubmit}>
            <TabPanel value={tabValue} index={0}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Tên phòng"
                    name="name"
                    value={formik.values.name}
                    onChange={formik.handleChange}
                    error={formik.touched.name && Boolean(formik.errors.name)}
                    helperText={formik.touched.name && formik.errors.name}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl fullWidth>
                    <InputLabel>Rạp chiếu phim</InputLabel>
                    <Select
                      name="theaterId"
                      value={formik.values.theaterId}
                      onChange={formik.handleChange}
                      error={
                        formik.touched.theaterId &&
                        Boolean(formik.errors.theaterId)
                      }
                      label="Rạp chiếu phim"
                    >
                      {mockTheaters.map((theater) => (
                        <MenuItem key={theater.id} value={theater.id}>
                          {theater.name}
                        </MenuItem>
                      ))}
                    </Select>
                    {formik.touched.theaterId && formik.errors.theaterId && (
                      <Typography variant="caption" color="error">
                        {formik.errors.theaterId}
                      </Typography>
                    )}
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Số hàng"
                    name="seatRows"
                    type="number"
                    value={formik.values.seatRows}
                    onChange={formik.handleChange}
                    error={
                      formik.touched.seatRows && Boolean(formik.errors.seatRows)
                    }
                    helperText={
                      formik.touched.seatRows && formik.errors.seatRows
                    }
                    inputProps={{ min: 1, max: 8 }}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Số cột"
                    name="seatColumns"
                    type="number"
                    value={formik.values.seatColumns}
                    onChange={formik.handleChange}
                    error={
                      formik.touched.seatColumns &&
                      Boolean(formik.errors.seatColumns)
                    }
                    helperText={
                      formik.touched.seatColumns && formik.errors.seatColumns
                    }
                    inputProps={{ min: 1, max: 12 }}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl fullWidth>
                    <InputLabel>Loại phòng</InputLabel>
                    <Select
                      name="roomType"
                      value={formik.values.roomType}
                      onChange={formik.handleChange}
                      error={
                        formik.touched.roomType &&
                        Boolean(formik.errors.roomType)
                      }
                      label="Loại phòng"
                    >
                      {roomTypes.map((type) => (
                        <MenuItem key={type} value={type}>
                          {type}
                        </MenuItem>
                      ))}
                    </Select>
                    {formik.touched.roomType && formik.errors.roomType && (
                      <Typography variant="caption" color="error">
                        {formik.errors.roomType}
                      </Typography>
                    )}
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl fullWidth>
                    <InputLabel>Trạng thái</InputLabel>
                    <Select
                      name="status"
                      value={formik.values.status}
                      onChange={formik.handleChange}
                      error={
                        formik.touched.status && Boolean(formik.errors.status)
                      }
                      label="Trạng thái"
                    >
                      {statusOptions.map((option) => (
                        <MenuItem key={option.value} value={option.value}>
                          {option.label}
                        </MenuItem>
                      ))}
                    </Select>
                    {formik.touched.status && formik.errors.status && (
                      <Typography variant="caption" color="error">
                        {formik.errors.status}
                      </Typography>
                    )}
                  </FormControl>
                </Grid>
              </Grid>
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
              {renderSeatTypeSelection()}
              {renderSeatLayoutGrid()}
            </TabPanel>
          </form>
        </DialogContent>
        <DialogActions>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              width: "100%",
              padding: "10px",
            }}
          >
            <Button
              onClick={handleCreateSeatsTab}
              variant="contained"
              disabled={tabValue !== 0 || dialogType === 'edit'}
            >
              Tạo ghế
            </Button>
            <div style={{ display: "flex", gap: "10px" }}>
              <Button onClick={handleCloseDialog}>Hủy</Button>
              {dialogType === 'add' ? (
                <Button
                  onClick={handleAddRoomWithSeats}
                  variant="contained"
                  disabled={tabValue !== 1}
                >
                  Thêm
                </Button>
              ) : (
                <Button
                  onClick={handleUpdateRoom}
                  variant="contained"
                  disabled={tabValue !== 0}
                >
                  Lưu
                </Button>
              )}
            </div>
          </div>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
      >
        <DialogTitle>Xác nhận xóa</DialogTitle>
        <DialogContent>
          <Typography>
            Bạn có chắc chắn muốn xóa phòng chiếu này? Hành động này không thể
            hoàn tác.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>Hủy</Button>
          <Button
            onClick={handleConfirmDelete}
            color="error"
            variant="contained"
          >
            Xóa
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RoomManagement;
