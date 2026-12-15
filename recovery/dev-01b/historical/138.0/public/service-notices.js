(() => {
  const settings = () => window.bsPushConfig || {};
  let registration;

  async function send(command) {
    if (!navigator.serviceWorker || !window.isSecureContext) return null;
    registration ||= navigator.serviceWorker.register('./service-notice-worker.js', {scope: './'})
      .then(() => navigator.serviceWorker.ready)
      .catch(error => { registration = null; throw error; });
    const worker = (await registration).active;
    const channel = new MessageChannel();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        channel.port1.close();
        reject(Error('worker'));
      }, 12000);
      channel.port1.onmessage = ({data}) => {
        clearTimeout(timeout);
        channel.port1.close();
        if (data?.ok) resolve(data.value);
        else reject(Error('worker'));
      };
      worker.postMessage(command, [channel.port2]);
    });
  }

  window.bsServiceNotices = Object.freeze({
    update: snapshot => send({type: 'update', snapshot}),
    pair: (profile, code) => send({type: 'pair', profile, code, config: settings()}),
    target: ticket => send({type: 'target', ticket})
  });
})();
