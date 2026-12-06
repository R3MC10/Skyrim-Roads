# Play Roads of the North through a local MCP client on Windows

Use the installed game executable from a build that supports `--dot-mcp`. Close any running game window before starting the local client. The client launches the visible Windows game with your normal game profile. Windows Electron needs `ELECTRON_NO_ATTACH_CONSOLE` to leave the MCP pipes attached.

Add the server to the local Codex configuration and replace the example path with the installed executable's full path. The path is to the game itself, inside the installation directory.

```toml
[mcp_servers.roads_game]
command = 'C:\absolute\path\Roads of the North.exe'
args = ['--dot-mcp']

[mcp_servers.roads_game.env]
ELECTRON_NO_ATTACH_CONSOLE = '1'
```

Run the play task in a local Codex session on the same Windows computer and verify that `roads_game` appears in its MCP tools. To assign the task through Dot, allow that computer in Dot's **Computers** settings and start a supported local Codex task there. [Codex MCP setup](https://developers.openai.com/codex/mcp) · [Connect a computer to Dot](https://learn.chatgpt.com/docs/dots/computers-and-apps)

Open your game save. In the native **Game pilot** menu, select **Open panel** and click **Start pilot** when you are ready to grant access. Keep the game in the foreground while watching. F9 stops access and leaves the window open. The client disconnecting ends access and closes the game normally. Start the pilot again in the game to grant fresh consent after F9 or a loss of focus.

| Tool | Purpose |
| --- | --- |
| `game_status` | Check whether pilot consent is active. |
| `game_frame` | Get a JPEG of the game window during the pilot session. |
| `game_action` | Open World, Journal, Hero, Area or Places, attack, end the turn, or travel to the named place with a visible **Go** button in Places. |
