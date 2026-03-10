import { createSlice, PayloadAction } from "@reduxjs/toolkit";

type AppState = {
  activeRootSlug: string | null;
};

const initialState: AppState = {
  activeRootSlug: null,
};

const appSlice = createSlice({
  name: "app",
  initialState,
  reducers: {
    setActiveRootSlug(state, action: PayloadAction<string | null>) {
      state.activeRootSlug = action.payload;
    },
  },
});

export const { setActiveRootSlug } = appSlice.actions;
export default appSlice.reducer;
