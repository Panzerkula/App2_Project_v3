Contains the loadGame-function, as well as a collection of rules for game-specific functions. 
Function "loadGame" fetches the game from the database and attaches it to the request as req.game, or returns a 404. It must run before the rules below
Function "requirePlayer" requires you to be a player in the game to perform certain actions
Function "requireGameOwner" requires game ownership to perform a certain action
Function "requireStatus" requires the game to have a certain status (waiting, started or finished)
Function "forbidIfFinished" blocks actions based on if the game status is finished
Function "validatePlayerName" returns a 400 if the name of a new player is missing or empty. It doesn't need loadGame
