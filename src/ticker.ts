// Browsers slow page timers in hidden tabs to as little as once a minute.
// Worker timers keep their pace, so alerts arrive on time in the background.
setInterval(() => postMessage(null), 100);
