// Options de connexion MySQL communes à l'application et aux scripts.
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1'];

// MySQL 8 (caching_sha2_password) envoie sa clé publique au client lors de la
// première connexion d'un compte. Sans TLS, ce n'est sûr que si le serveur est
// sur la même machine (ou sur un réseau privé, ex. réseau Docker interne).
// DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true|false force le comportement.
function allowPublicKeyRetrieval(host) {
    const flag = process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL;
    if (flag === 'true') return true;
    if (flag === 'false') return false;
    return LOCAL_HOSTS.includes(host);
}

function connectionOptions(overrides = {}) {
    const host = overrides.host || process.env.DB_HOST || 'localhost';
    return {
        host,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        allowPublicKeyRetrieval: allowPublicKeyRetrieval(host),
        ...overrides,
    };
}

module.exports = { connectionOptions };
