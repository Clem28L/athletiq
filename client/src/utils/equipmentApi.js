// Server requests for cards, questions and answers.
import { logoutUser } from "@/stores/auth";

// Call the Equipment API with the token
export async function equipmentRequest(path, method, body) {
  let response;
  try {
    response = await fetch("http://localhost:3000/api/equipment" + path, {
      method,
      headers: {
        Authorization: "Bearer " + localStorage.getItem("token"),
        "Content-Type": "application/json",
      },
      body,
    });
  } catch {
    throw new Error("Cannot connect to the server. Check your connection and try again.");
  }

  // Session expired
  if (response.status === 401) {
    logoutUser();
    return null;
  }

  const data = await response.json().catch(() => {
    throw new Error("The server response could not be read. Please try again.");
  });

  if (!response.ok) {
    const error = new Error(data.error || "The equipment request could not be completed. Please try again.");
    error.status = response.status;
    throw error;
  }

  return data;
}
