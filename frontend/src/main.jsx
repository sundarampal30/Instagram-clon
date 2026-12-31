
import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { persistStore } from "redux-persist";
import { PersistGate } from "redux-persist/integration/react";

import App from "./App.jsx";
import store from "./redux/store.js";
import { SocketProvider } from "./context-post/SocketContext.jsx";
import { StoryProvider } from "./context-post/StoryContext.jsx";

import "./index.css";

const persistor = persistStore(store);

ReactDOM.createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <PersistGate loading={null} persistor={persistor}>
      <SocketProvider>
        <StoryProvider>
          <App />
        </StoryProvider>
      </SocketProvider>
    </PersistGate>
  </Provider>
);
