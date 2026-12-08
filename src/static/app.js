document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  let messageTimeout;

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");

    clearTimeout(messageTimeout);
    messageTimeout = setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function createActivityCard(name, details) {
    const activityCard = document.createElement("div");
    activityCard.className = "activity-card";

    const title = document.createElement("h4");
    title.textContent = name;

    const description = document.createElement("p");
    description.textContent = details.description;

    const schedule = document.createElement("p");
    const scheduleLabel = document.createElement("strong");
    scheduleLabel.textContent = "Schedule: ";
    schedule.append(scheduleLabel, document.createTextNode(details.schedule));

    const availability = document.createElement("p");
    const availabilityLabel = document.createElement("strong");
    availabilityLabel.textContent = "Availability: ";
    const spotsLeft = details.max_participants - details.participants.length;
    availability.append(
      availabilityLabel,
      document.createTextNode(`${spotsLeft} spots left`),
    );

    const participantsHeading = document.createElement("p");
    const participantsLabel = document.createElement("strong");
    participantsLabel.textContent = "Participants:";
    participantsHeading.appendChild(participantsLabel);

    const participantsList = document.createElement("ul");
    participantsList.className = "participants-list";

    if (details.participants.length === 0) {
      const emptyItem = document.createElement("li");
      emptyItem.textContent = "No participants yet.";
      participantsList.appendChild(emptyItem);
    } else {
      details.participants.forEach((email) => {
        const participantItem = document.createElement("li");
        participantItem.className = "participant-item";

        const participantEmail = document.createElement("span");
        participantEmail.textContent = email;

        const unregisterButton = document.createElement("button");
        unregisterButton.type = "button";
        unregisterButton.className = "unregister-button";
        unregisterButton.textContent = "Unregister";
        unregisterButton.setAttribute(
          "aria-label",
          `Unregister ${email} from ${name}`,
        );
        unregisterButton.addEventListener("click", () => {
          unregisterParticipant(name, email, unregisterButton);
        });

        participantItem.append(participantEmail, unregisterButton);
        participantsList.appendChild(participantItem);
      });
    }

    activityCard.append(
      title,
      description,
      schedule,
      availability,
      participantsHeading,
      participantsList,
    );
    return activityCard;
  }

  function renderActivities(activities) {
    const selectedActivity = activitySelect.value;
    activitiesList.replaceChildren();
    activitySelect.replaceChildren();

    const placeholderOption = document.createElement("option");
    placeholderOption.value = "";
    placeholderOption.textContent = "-- Select an activity --";
    activitySelect.appendChild(placeholderOption);

    Object.entries(activities).forEach(([name, details]) => {
      activitiesList.appendChild(createActivityCard(name, details));

      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      activitySelect.appendChild(option);
    });

    if (Object.hasOwn(activities, selectedActivity)) {
      activitySelect.value = selectedActivity;
    }
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      if (!response.ok) {
        throw new Error("Failed to load activities");
      }
      const activities = await response.json();
      renderActivities(activities);
    } catch (error) {
      const errorMessage = document.createElement("p");
      errorMessage.textContent = "Failed to load activities. Please try again later.";
      activitiesList.replaceChildren(errorMessage);
      console.error("Error fetching activities:", error);
    }
  }

  async function unregisterParticipant(activity, email, button) {
    button.disabled = true;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        { method: "DELETE" },
      );
      const result = await response.json();

      if (!response.ok) {
        showMessage(result.detail || "Failed to unregister participant.", "error");
        button.disabled = false;
        return;
      }

      showMessage(result.message, "success");
      await fetchActivities();
    } catch (error) {
      showMessage("Failed to unregister participant. Please try again.", "error");
      button.disabled = false;
      console.error("Error unregistering participant:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        signupForm.reset();
        await fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
