// ───────────────────────────────────────────────────────────────
//  CLIENT  (React + Vite + Socket.IO client)
//  Ye "socket" wala side hai — browser sirf KHUD ko represent karta hai.
//  Yahan "io" (group) ka concept nahi hota.
// ───────────────────────────────────────────────────────────────

import React, { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  Box,
  Button,
  Container,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

const App = () => {
  // useMemo: socket connection sirf EK BAAR bane, har render pe naya nahi.
  // (Agar useMemo na ho to har keystroke pe naya connection banega — bug!)
  const socket = useMemo(() => io("http://localhost:3000"), []);

  const [username, setUsername] = useState("");
  const [joined, setJoined] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]); // saare chat messages
  const [myId, setMyId] = useState("");         // apni socket id (left/right ke liye)

  const bottomRef = useRef(null); // naya message aaye to neeche scroll karne ke liye

  // ── Saare listeners ek hi useEffect me register karo ──
  useEffect(() => {
    // socket.on(...) = SUNNA. Naam server ke emit se exactly match hona chahiye.

    socket.on("connect", () => {
      console.log("Connected:", socket.id);
      setMyId(socket.id);
    });

    socket.on("welcome", (text) => {
      console.log(text);
    });

    // Server ne io.emit("receive", payload) kiya → yahan aata hai
    socket.on("receive", (data) => {
      setMessages((prev) => [...prev, { type: "chat", ...data }]);
    });

    // join/leave notifications
    socket.on("notice", (text) => {
      setMessages((prev) => [...prev, { type: "notice", text }]);
    });

    // CLEANUP: component hatne pe listeners hatao, warna duplicate ho jayenge
    return () => {
      socket.off("connect");
      socket.off("welcome");
      socket.off("receive");
      socket.off("notice");
    };
  }, [socket]);

  // Naya message aate hi sabse neeche scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleJoin = (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    socket.emit("join", username); // server ko apna naam BHEJO
    setJoined(true);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    socket.emit("message", message); // server ko message BHEJO
    setMessage("");
  };

  // ── Naam puchne wali screen ──
  if (!joined) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8 }}>
        <Typography variant="h4" gutterBottom>
          Socket.IO Chat
        </Typography>
        <form onSubmit={handleJoin}>
          <Stack direction="row" spacing={1}>
            <TextField
              fullWidth
              label="Apna naam likho"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <Button type="submit" variant="contained">
              Join
            </Button>
          </Stack>
        </form>
      </Container>
    );
  }

  // ── Chat screen ──
  return (
    <Container maxWidth="sm" sx={{ mt: 4 }}>
      <Typography variant="h5" gutterBottom>
        Chat — {username}
      </Typography>

      <Paper
        variant="outlined"
        sx={{ height: 400, overflowY: "auto", p: 2, mb: 2, bgcolor: "#fafafa" }}
      >
        {messages.map((m, i) => {
          if (m.type === "notice") {
            return (
              <Typography
                key={i}
                variant="caption"
                display="block"
                align="center"
                color="text.secondary"
                sx={{ my: 1 }}
              >
                {m.text}
              </Typography>
            );
          }

          const mine = m.id === myId; // mera message? to right side
          return (
            <Box
              key={i}
              sx={{
                display: "flex",
                justifyContent: mine ? "flex-end" : "flex-start",
                mb: 1,
              }}
            >
              <Box
                sx={{
                  bgcolor: mine ? "primary.main" : "grey.300",
                  color: mine ? "white" : "black",
                  px: 1.5,
                  py: 0.75,
                  borderRadius: 2,
                  maxWidth: "75%",
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: "bold" }}>
                  {mine ? "You" : m.user}
                </Typography>
                <Typography variant="body2">{m.text}</Typography>
                <Typography variant="caption" sx={{ opacity: 0.7 }}>
                  {m.time}
                </Typography>
              </Box>
            </Box>
          );
        })}
        <div ref={bottomRef} />
      </Paper>

      <form onSubmit={handleSend}>
        <Stack direction="row" spacing={1}>
          <TextField
            fullWidth
            label="Message likho"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <Button type="submit" variant="contained">
            Send
          </Button>
        </Stack>
      </form>
    </Container>
  );
};

export default App;
