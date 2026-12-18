import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { fakeJwt, resetBrowser } from "../helpers/browser.mjs";
import { getTokenExpiration, getUser, isAuthenticated, redirectIfAuthenticated, requireAuth, saveToken, saveUser, updateUser } from "../../assets/js/auth.js";

beforeEach(resetBrowser);

test("sem token não está autenticado e vai para o login", () => {
    assert.equal(isAuthenticated(), false);
    requireAuth();
    assert.equal(window.location.href, "./index.html");
});

test("token vencido derruba a sessão", () => {
    saveToken(fakeJwt({ exp: 1000 }));
    saveUser({ username: "ana" });
    requireAuth();
    assert.equal(window.location.href, "./index.html");
    assert.equal(localStorage.getItem("dlu_token"), null);
    assert.equal(getUser(), null);
});

test("token válido mantém a sessão; quem já está logado vai para o painel", () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    saveToken(fakeJwt({ exp }));
    assert.equal(getTokenExpiration(localStorage.getItem("dlu_token")), exp * 1000);
    assert.equal(isAuthenticated(), true);
    redirectIfAuthenticated();
    assert.equal(window.location.href, "./dashboard.html");
});

test("token sem exp ou ilegível conta como presente (o servidor decide)", () => {
    saveToken("token-opaco");
    assert.equal(getTokenExpiration("token-opaco"), null);
    assert.equal(isAuthenticated(), true);
});

test("usuário corrompido no localStorage não quebra o app", () => {
    localStorage.setItem("dlu_user", "{quebrado");
    assert.equal(getUser(), null);
    updateUser({ current_level: 2 });
    assert.deepEqual(getUser(), { current_level: 2 });
});
