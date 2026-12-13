import { test, expect } from "bun:test";
import axios from "axios";
import { BACKEND_URL } from "./config";

// test("signup route should return 200", async () => {
// 	const response = await axios.post(
// 		"http://localhost:3000/api/v1/user/signup",
// 		{
// 			username: "testuser" + Math.random(),
// 			password: "testpassword",
// 		},
// 	);
// 	console.log(response)
// 	expect(response.status).toBe(200);
// 	expect(response.data).toHaveProperty("message");
// });

// test("signin route should return 200", async () => {

// 	const username = "testuser" + Math.random()
// 	const password = "testpassword"

// 	const SignInResponse = await axios.post(
// 		"http://localhost:3000/api/v1/user/signup",
// 		{
// 			username,
// 			password
// 		},
// 	);

// 	console.log(SignInResponse)
// 	expect(SignInResponse.status).toBe(200);
// 	expect(SignInResponse.data).toHaveProperty("message");

// 	const response = await axios.post(
// 		"http://localhost:3000/api/v1/user/signin",
// 		{
// 			username,
// 			password,
// 		},
// 	);
// 	console.log(response.data.token)

// 	expect(response.status).toBe(200);
// 	expect(response.data).toHaveProperty("message");

// });

test("prompt route should return 200", async () => {
	const username = 'username' + Math.random()
	const password = 'password'
	const id = String(Math.floor(Math.random() * 100))

	const signupResponse = await axios.post(`${BACKEND_URL}/user/signup`, {
		username,
		password
	})

	expect(signupResponse.status).toBe(200)

	const signinResponse = await axios.post(`${BACKEND_URL}/user/signin`, {
		username,
		password
	})
	expect(signinResponse.status).toBe(200)
	const token = signinResponse.data.token

	const promptresponse = await axios.post(`${BACKEND_URL}/chat/prompt`, {
		prompt: 'create a todo app',
		title: 'todo'
	}, {
		headers: {
			authorization: `Bearer ${token}`
		}
	})

	console.log(promptresponse)
	expect(promptresponse.status).toBe(200)
	expect(promptresponse.data.message).toBe("Agent loop started")

})
