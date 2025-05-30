import React, { createContext, useEffect, useState } from 'react';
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

  useEffect(() => {
    let client: Client | null = null;
    let interval: NodeJS.Timeout;

    const connectSocket = () => {
      const socket = new SockJS('http://localhost:8080/api/v1/websocket');
      client = new Client({
        webSocketFactory: () => socket,
        reconnectDelay: 5000,
        heartbeatIncoming: 10000, // server sẽ gửi ping mỗi 10s
        heartbeatOutgoing: 10000, // client sẽ gửi ping mỗi 10s
        onConnect: () => {
          console.log('STOMP connected');
        },
        onStompError: frame => {
          console.error('STOMP error:', frame.headers['message']);
        }
      });
      setStompClient(client);
      client.activate();
    };

    connectSocket();
    interval = setInterval(() => {
      if (client) {
        client.deactivate();
      }
      connectSocket();
    }, 15000); // 1 phút

    return () => {
      if (client) {
        client.deactivate();
      }
      clearInterval(interval);
    };
  }, []);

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
