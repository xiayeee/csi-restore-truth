import './config.js';

const apiBaseUrl = (window.CSI_CONFIG?.apiBaseUrl || window.location.origin).replace(/\/$/, '');
const socketClient = document.createElement('script');
socketClient.src = `${apiBaseUrl}/socket.io/socket.io.js`;
socketClient.onload = () => import('./app.js');
socketClient.onerror = () => {
  document.querySelector('#app').innerHTML = '<main class="loading-screen"><div class="case-loader is-still">CSI</div><div class="loading-copy"><h1>联机服务暂时无法连接</h1><p>免费后端可能正在冷启动，请约一分钟后刷新页面。</p></div><button class="btn btn-primary" onclick="location.reload()">重新连接</button></main>';
};
document.head.appendChild(socketClient);
