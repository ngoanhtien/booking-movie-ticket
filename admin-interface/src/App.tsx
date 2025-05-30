import React, { createContext, useEffect, useRef, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import theme from './theme';
import AppRoutes from './routes';
import { store } from './store';
import AuthCheck from './components/AuthCheck';
import './i18n';
import './utils/axios'; // Chỉ cần import để đảm bảo cấu hình được áp dụng
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5 minutes
      refetchOnWindowFocus: false,
    },
  },
});

// Create a context for the socket and setter
export const SocketContext = createContext<{
  socket: Client | null;
  setSocket: (client: Client | null) => void;
}>({ socket: null, setSocket: () => {} });

const App: React.FC = () => {
  const [stompClient, setStompClient] = useState<Client | null>(null);
  const clientRef = useRef<Client | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);
  const [count, setCount] = useState(0);

  const connectSocket = React.useCallback(() => {
    if (clientRef.current && clientRef.current.connected) {
      // Đã kết nối, không cần reconnect
      return;
    }
    if (clientRef.current) {
      clientRef.current.deactivate();
    }
    console.log('Đang thực hiện kết nối lại socket...');
    const socket = new SockJS('http://localhost:8080/api/v1/websocket');
    clientRef.current = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 0, // Tắt auto-reconnect của stompjs, tự mình quản lý
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        console.log('STOMP connected');
        if (reconnectTimeout.current) {
          clearTimeout(reconnectTimeout.current);
          reconnectTimeout.current = null;
        }
      },
      onStompError: frame => {
        console.error('STOMP error:', frame.headers['message']);
      },
      onDisconnect: () => {
        console.log('STOMP disconnected, reconnecting...');
        if (!reconnectTimeout.current) {
          reconnectTimeout.current = setTimeout(connectSocket, 1000);
        }
      }
    });
    setStompClient(clientRef.current);
    clientRef.current.activate();
    // Nếu sau 1s vẫn chưa connect, thử lại
    if (!reconnectTimeout.current) {
      reconnectTimeout.current = setTimeout(connectSocket, 1000);
    }
  }, []);

  useEffect(() => {
    connectSocket();
    return () => {
      if (clientRef.current) clientRef.current.deactivate();
      if (reconnectTimeout.current) clearTimeout(reconnectTimeout.current);
    };
  }, [connectSocket]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCount(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    console.log('count', count);
    if(count) {
      connectSocket();
    }
  }, [count]);

  return (
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <QueryClientProvider client={queryClient}>
          <SocketContext.Provider value={{ socket: stompClient, setSocket: setStompClient }}>
            <BrowserRouter>
              <AuthCheck />
              <AppRoutes />
            </BrowserRouter>
          </SocketContext.Provider>
        </QueryClientProvider>
      </ThemeProvider>
    </Provider>
  );
};

export default App;
