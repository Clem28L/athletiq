import { logoutUser } from "@/stores/auth";

// Use the same login and error handling in both nutrition screens.
export async function nutritionRequest(router, path, method = "GET", body) {
  const options = {
    method: method,
    headers: { Authorization: "Bearer " + localStorage.getItem("token") },
  };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch("http://localhost:3000/api/nutrition" + path, options);
  } catch {
    throw new Error("Cannot connect to the server. Check your connection and try again.");
  }
  // Return to login when the session has ended.
  if (response.status === 401) {
    logoutUser();
    await router.replace("/login");
    throw new Error("Your session has expired. Please log in again.");
  }
  const data = await response.json().catch(() => {
    throw new Error("The server response could not be read. Please try again.");
  });
  if (!response.ok) {
    throw new Error(data.error || "The nutrition request could not be completed. Please try again.");
  }
  return data;
}
