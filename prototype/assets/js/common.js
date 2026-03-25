document.addEventListener("DOMContentLoaded", () => {
  const body = document.body;
  const screen = body.querySelector(".phone-screen");
  if (!screen) return;

  const statusBar = document.createElement("div");
  statusBar.className = "status-bar";
  statusBar.innerHTML = `
    <span>9:41</span>
    <div class="status-bar__icons">
      <i class="fa-solid fa-signal"></i>
      <i class="fa-solid fa-wifi"></i>
      <i class="fa-solid fa-battery-full"></i>
    </div>
  `;
  screen.appendChild(statusBar);

  const active = body.dataset.tab || "chat";
  const tabBar = document.createElement("div");
  tabBar.className = "tab-bar";
  tabBar.innerHTML = `
    <div class="tab-bar__inner">
      <button class="tab-item ${active === "chat" ? "is-active" : ""}" type="button">
        <i class="fa-solid fa-comment-dots"></i><span>聊天</span>
      </button>
      <button class="tab-item ${active === "contacts" ? "is-active" : ""}" type="button">
        <i class="fa-solid fa-user-group"></i><span>联系人</span>
      </button>
      <button class="tab-item ${active === "profile" ? "is-active" : ""}" type="button">
        <i class="fa-solid fa-sparkles"></i><span>我的</span>
      </button>
      <button class="tab-item ${active === "settings" ? "is-active" : ""}" type="button">
        <i class="fa-solid fa-gear"></i><span>设置</span>
      </button>
    </div>
  `;
  screen.appendChild(tabBar);
});
