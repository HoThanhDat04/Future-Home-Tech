document.getElementById("form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const user_login_name = document.getElementById("user_login_name").value.trim();
  const user_password = document.getElementById("user_password").value.trim();

  // Kiểm tra đầu vào
  if (!user_login_name) {
    alert("Vui lòng nhập tên đăng nhập hoặc số điện thoại!");
    return;
  }

  if (user_password.length < 3) {
    alert("Mật khẩu phải có ít nhất 3 ký tự!");
    return;
  }

  try {
    const res = await fetch("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_login_name, user_password }),
    });

    const data = await res.json();
    if (data.status === "success") {
  alert("✅ " + data.success);
  setTimeout(() => {
    window.location.href = "/";
  }, 800);
} else {
  alert("❌ " + data.error);
}
  } catch (error) {
    console.error("Lỗi đăng nhập:", error);
    alert("Đã xảy ra lỗi, vui lòng thử lại sau.");
  }
});
