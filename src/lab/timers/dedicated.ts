import { finish, type Trial } from "./trials";
self.onmessage = ({ data }: { data: Trial }) => {
  setTimeout(
    () => {
      void finish(data.id, async (run) => self.postMessage(run)).catch(() =>
        self.postMessage("error"),
      );
    },
    Math.max(0, data.end - Date.now()),
  );
};
