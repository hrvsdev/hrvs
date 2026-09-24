---
title: Keeping the key out of the server
description: How one character in a URL lets a web app share encrypted data without ever seeing the key.
date: 2026-09-24
draft: true
---

When I built [Secretly](/work/secretly), I needed a way to hand someone an encryption key along with a link, without the server ever getting a copy.

The answer is the URL fragment: everything after `#`.

```
st.hrvs.dev/abc123#k3Y9...
```

Browsers keep the fragment to themselves. It's never part of the HTTP request, so it never reaches the server, its logs or a proxy along the way. JavaScript on the page can still read it through `location.hash`.

That gives a simple flow:

1. The sender's browser generates a random key and encrypts the secret.
2. Only the ciphertext is uploaded. The server returns an ID.
3. The link combines the two: the ID in the path, the key in the fragment.
4. The recipient's browser fetches the ciphertext by ID and decrypts it with the key from the fragment.

The server stores data it cannot read, and the link is the only thing that can unlock it.

## The catch

The fragment doesn't reach the server, but it does live wherever the link goes: chat history, browser history and anything that previews links. That's why Secretly deletes the secret after the first read. A leaked link is only dangerous until someone opens it.

<!-- Draft: expand, then set `draft: false` to publish. -->
