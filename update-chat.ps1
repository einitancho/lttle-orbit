$path = ".\src\App.jsx"

$source = Get-Content $path -Raw

$old = @'
      if (!error && active) {
        setMessages((previous) => {
          const merged = [...previous];

          (data || []).forEach((item) => {
            if (!merged.some((existing) => existing.id === item.id)) {
              merged.push(item);
            }
          });

          return merged.sort(
            (a, b) => new Date(a.created_at) - new Date(b.created_at)
          );
        });
      }
'@

$new = @'
      if (!error && active) {
        setMessages(data || []);
      }
'@

if (-not $source.Contains($old)) {
    Write-Host "Не найден блок загрузки сообщений. Файл не изменён."
    exit
}

$source = $source.Replace($old, $new)

$source = $source.Replace(
    "    loadMessages();",
    "    loadMessages();`r`n    const messagesTimer = setInterval(loadMessages, 2000);"
)

$source = $source.Replace(
    "    return () => {`r`n      active = false;",
    "    return () => {`r`n      clearInterval(messagesTimer);`r`n      active = false;"
)

$clearFunction = @'
  const clearConversation = async () => {
    if (!window.confirm("Delete the entire conversation?")) return;

    const { error } = await supabase
      .from("messages")
      .delete()
      .eq("world_id", world.id);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    setMessages([]);
  };

'@

$source = $source.Replace(
    "  const sendMessage = async (event) => {",
    $clearFunction + "  const sendMessage = async (event) => {"
)

$source = $source.Replace(
    "                    <small>little orbit messages</small>",
    "                    <small>little orbit messages</small>`r`n                    <button type=`"button`" onClick={clearConversation} className=`"clear-chat-button`">Clear</button>"
)

$backup = "$path.before-chat-update"
Copy-Item $path $backup -Force

Set-Content -Path $path -Value $source -Encoding UTF8

Write-Host "Done. Backup: $backup"