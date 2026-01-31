async function loadLeaderboard() {
  try {
    const res = await fetch("/leaderboard.json");
    if (!res.ok) throw new Error("Failed to load leaderboard");
    const data = await res.json();
    renderTable(data);
  } catch (error) {
    console.error("Error loading leaderboard:", error);
    showStatus("❌ Failed to load leaderboard", "error");
  }
}

function renderTable(data) {
  const tbody = document.querySelector("#leaderboardTable tbody");
  tbody.innerHTML = "";

  // Sort teams by rank before showing
  data.sort((a, b) => a.rank - b.rank);

  data.forEach((team, i) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><input type="text" value="${team.team}" data-index="${i}" data-field="team"></td>
      <td><input type="number" value="${team.kills}" data-index="${i}" data-field="kills" min="0"></td>
      <td><input type="number" value="${team.pos_points}" data-index="${i}" data-field="pos_points" min="0"></td>
      <td>
        <select data-index="${i}" data-field="eliminated">
          <option value="false" ${!team.eliminated ? "selected" : ""}>Active</option>
          <option value="true" ${team.eliminated ? "selected" : ""}>Eliminated</option>
        </select>
      </td>
    `;
    tbody.appendChild(row);
  });
}

function showStatus(message, type = "success") {
  const statusDiv = document.getElementById("status");
  statusDiv.textContent = message;
  statusDiv.className = type;
  statusDiv.style.display = "block";

  setTimeout(() => {
    statusDiv.style.display = "none";
  }, 3000);
}

document.getElementById("saveBtn").addEventListener("click", async () => {
  try {
    const rows = document.querySelectorAll("tbody tr");

    

    const updated = Array.from(rows).map((row) => {
  const inputs = row.querySelectorAll("input, select");

  const team = inputs[0].value;
  const kills = parseInt(inputs[1].value) || 0;
  const pos_points = parseInt(inputs[2].value) || 0;
  const total_points = kills + pos_points;
  const eliminated = inputs[3].value === "true";

  return { team, kills, pos_points, total_points, eliminated };
});

// 🧮 Sort teams by total points (desc), then kills (desc), then pos_points (desc)
updated.sort((a, b) => {
  if (b.total_points !== a.total_points) return b.total_points - a.total_points;
  if (b.kills !== a.kills) return b.kills - a.kills;
  return b.pos_points - a.pos_points;
});

// 🏆 Assign ranks dynamically based on sorted order
updated.forEach((team, index) => {
  team.rank = index + 1;
});

    

    const response = await fetch("/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated),
    });

    if (!response.ok) throw new Error("Failed to update");

    await response.json();
    showStatus("✅ Leaderboard Updated Live 🚀", "success");

    // Reload table with updated totals
    renderTable(updated);

  } catch (error) {
    console.error("Error saving:", error);
    showStatus("❌ Failed to update leaderboard", "error");
  }
});

// Load leaderboard on page load
loadLeaderboard();
