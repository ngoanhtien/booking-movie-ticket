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
    const socket = new SockJS('http://localhost:8080/api/v1/websocket');
    const client = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 5000,
      onConnect: () => {
        console.log('STOMP connected');
      },
      onStompError: frame => {
        console.error('STOMP error:', frame.headers['message']);
      }
    });
    setStompClient(client);
    client.activate();

    return () => {
      client.deactivate();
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
