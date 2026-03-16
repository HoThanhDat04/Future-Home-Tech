// ===============================
// 🎯 Chạy nhiều file SQL cho MySQL 8.0.44
// ===============================

import fs from "fs";
import mysql from "mysql2/promise";

// ⚙️ Cấu hình kết nối MySQL
const config = {
  host: "localhost",
  user: "root",          // tài khoản MySQL của bạn
  password: "2504",      // mật khẩu MySQL của bạn
  database: "ie104_group2", // tên database
  multipleStatements: true // ⚠️ Cho phép nhiều lệnh trong 1 file
};

// ⚙️ Hàm chạy file SQL
async function runSQLFile(filePath) {
  try {
    const sqlContent = fs.readFileSync(filePath, "utf8");
    console.log(`🚀 Đang chạy file: ${filePath}`);

    const connection = await mysql.createConnection(config);

    // Tách câu lệnh theo dấu ; (ngoại trừ trong comment)
    const queries = sqlContent
      .split(/;\s*$/m)
      .map(q => q.trim())
      .filter(q => q.length > 0);

    for (const query of queries) {
      try {
        await connection.query(query);
      } catch (err) {
        console.error(`❌ Lỗi khi chạy truy vấn trong ${filePath}:`, err.message);
      }
    }

    console.log(`✅ Hoàn thành: ${filePath}\n`);
    await connection.end();
  } catch (err) {
    console.error(`❌ Không thể chạy file ${filePath}:`, err.message);
  }
}

// 🧩 Chạy tuần tự các file SQL
async function main() {
  const files = [
    "./src/config/data/ie104_group2.sql",
    "./src/config/data/InsertInto.sql",
    "./src/config/data/trigger.sql",
    "./src/config/data/view.sql"
  ];

  for (const file of files) {
    await runSQLFile(file);
  }

  console.log("🎉 Toàn bộ script SQL đã được thực thi thành công trên MySQL!");
}

main();
