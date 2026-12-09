# TrollStore IPA 1.141.0（277）

只生成 TrollStore 未签名 IPA，不构建 Android，不上传应用商店。Bundle ID 保持 com.zwthys.ccpocket，桌面名称保持 CC Pocket。源码基于已验证的升级提交 184995065b4ae。

IPA 如复用同版已完成的原生编译，会先验证原产物 SHA-256，再只修正原生显示名称并重新打包和生成校验文件。应用 Dart/原生代码及版本保持一致，源码差异检查限定为版本号和原生名称。

下载 Actions ZIP 后解压，在目录内用 shasum -a 256 -c SHA256SUMS 校验。IPA 仅供支持 TrollStore 的设备安装，真机升级和通知功能尚未验证。DeepSeek 密钥只在 Bridge 配置，不进入手机包。
