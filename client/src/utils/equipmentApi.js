// Server requests for cards, questions and answers.
import { logoutUser } from "@/stores/auth";

// Call the Equipment API with the token
export async function equipmentRequest(path, method, body) {
  const response = await fetch("http://localhost:3000/api/equipment" + path, {
    method,
    headers: {
      Authorization: "Bearer " + localStorage.getItem("token"),
      "Content-Type": "application/json",
    },
    body,
  });

  // Session expired
  if (response.status === 401) {
    logoutUser();
    return null;
  }

  if (!response.ok) {
    const error = new Error("Equipment request failed.");
    error.status = response.status;
    throw error;
  }

  return response.json();
}
