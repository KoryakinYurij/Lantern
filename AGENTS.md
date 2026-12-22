# Lantern

Корень авторского проекта — папка с этим файлом и README.md. Для восстановления контекста начни с README.md. Журналы находятся в outputs/Workshop, авторские навыки в .agents/skills.

В outputs/Lantern/AGENTS.md сохранено задание первого испытания. Оно относится к тому испытанию. Текущую цель определяет запрос пользователя. Обсуждение следующей версии сохранено в outputs/Workshop/TASK-02.md.

## GitHub CLI on this Windows computer

For authorized GitHub CLI commands in a sandboxed Codex PowerShell, use the local launcher. For example:

    & (Join-Path $env:USERPROFILE 'AppData\Local\OpenAI\Codex\GitHub\gh.ps1') api user --jq '.login'

Pass normal gh arguments to the launcher. It loads the Windows-encrypted GitHub credential for the duration of the command. Keep credential values out of outputs, logs and project files. Use an account or repository lookup to verify access.
