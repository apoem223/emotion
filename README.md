## Emotion App - 情绪识别智能助手

基于 Vue + NestJS 的人类表情情绪识别系统。

## 项目结构

    emotion-app/
    ├── frontend/          # Vue 3 前端项目
    │   ├── src/
    │   │   ├── css/           # 样式文件
    │   │   ├── views/         # 页面组件
    │   │   ├── components/     # 公共组件
    │   │   ├── stores/         # Pinia 状态管理
    │   │   ├── router/         # 路由配置
    │   │   ├── utils/          # 工具函数
    │   │   └── images/         # 图片资源
    │   └── public/
    └── backend/           # NestJS 后端项目
        ├── src/
        │   ├── auth/           # 认证模块
        │   ├── user/           # 用户模块
        │   ├── emotion/        # 情绪模块
        │   └── chat/           # 聊天模块
        └── uploads/            # 上传文件目录

环境要求

- Node.js >= 20.19.0
- MySQL 8.0+
- Python 3.x (用于文档读取)

## 配置说明

后端配置

1. 创建 MySQL 数据库：

    CREATE DATABASE emotion_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

2. 修改 backend/.env 中的数据库配置：

    DB_HOST=localhost
    DB_PORT=3306
    DB_USERNAME=root
    DB_PASSWORD=你的MySQL密码
    DB_DATABASE=emotion_app

3. 安装依赖并启动：

    cd backend
    npm install
    npm run start:dev

前端配置

1. 安装依赖：

    cd frontend
    npm install

1. 启动开发服务器：

    npm run dev

前端运行在 http://localhost:3001

## 功能说明

1. 注册/登录

- 用户名：2-20位字母、中文或数字
- 密码：至少6位，包含字母和数字

2. 首页 - 情绪检测

- 点击摄像头拍照
- 通过百度AI情绪识别API检测情绪
- 支持8种情绪：中性、高兴、悲伤、愤怒、惊讶、恐惧、厌恶、轻蔑
- 可手动校正识别结果

3. 聊天页面

- AI助手"小晴"根据用户今日情绪发起对话
- 支持流式对话（SSE）
- 使用 SiliconFlow API 调用 Qwen 模型

4. 日历页面

- 查看历史情绪记录
- 情绪以emoji形式显示在对应日期

5. 我的页面

- 上传头像
- 修改用户名和密码

## 百度AI情绪识别配置

1. 访问 百度智能云
2. 创建情绪识别应用
3. 获取 Access Token
4. 将 Access Token 填入 backend/.env 中的 BAIDU_ACCESS_TOKEN

## SiliconFlow API 配置

API Key 已配置在 .env 文件中：

- SILICONFLOW_API_KEY=sk-zgofgtcwapfpmkyxllalurzffznftentimpcdvbefnjtccjk
- SILICONFLOW_BASE_URL=https://api.siliconflow.cn/v1

页面路由

  路径       	说明      
  /login   	登录页面    
  /register	注册页面    
  /home    	首页（情绪检测）
  /chat    	聊天页面    
  /calendar	日历页面    
  /profile 	个人中心    

## 技术栈

前端

- Vue 3 + Composition API
- Vue Router 5
- Pinia
- Element Plus
- Axios

后端

- NestJS
- TypeORM
- MySQL
- Axios (for AI API calls)
