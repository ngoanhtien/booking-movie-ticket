import { useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

export function useSocket() {
  const [connected, setConnected] = useState(false);
  const [socket, setSocket] = useState<Client | null>(null);
  const clientRef = useRef<Client | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    function connectSocket() {
      if (clientRef.current) {
        clientRef.current.deactivate();
      }
      const sock = new SockJS('http://localhost:8080/api/v1/websocket');
      const client = new Client({
        webSocketFactory: () => sock,
        reconnectDelay: 0,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        onConnect: () => {
          setConnected(true);
          setSocket(client);
          if (reconnectTimeout.current) {
            clearTimeout(reconnectTimeout.current);
            reconnectTimeout.current = null;
          }
        },
        onStompError: frame => {
          setConnected(false);
          console.error('STOMP error:', frame.headers['message']);
        },
        onDisconnect: () => {
          console.log('STOMP disconnected');
          setConnected(false);
          if (!reconnectTimeout.current) {
            reconnectTimeout.current = setTimeout(connectSocket, 1000);
          }
        }
      });
      clientRef.current = client;
      client.activate();
      // Luôn thử reconnect sau 1s
      reconnectTimeout.current = setTimeout(connectSocket, 1000);
    }

    connectSocket();

    return () => {
      if (clientRef.current) clientRef.current.deactivate();
      if (reconnectTimeout.current) clearTimeout(reconnectTimeout.current);
    };
  }, []);

  return { socket, connected };
} 