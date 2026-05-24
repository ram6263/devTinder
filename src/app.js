require("dotenv").config();
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
const { authAdmin } = require("./middlewares/auth");
const { connectDB } = require("./config/DB");
const cookieParser = require("cookie-parser");
const { userAuth } = require("./middlewares/auth");

const User = require("./models/user");
const { validateSignUpData } = require("./utils/validation");
app.use(express.json());
app.use(cookieParser());

app.post("/signup", async (req, res) => {
  //validate of data

  //encrypt the password

  const { firstName, lastName, emailId, password } = req.body;

  try {
    validateSignUpData(req);
    // const { password } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);

    //creating a new instance of the user model
    const user = new User({
      firstName,
      lastName,
      emailId,
      password: passwordHash,
    });
    await user.save();
    res.send("user added succesfully");
  } catch (error) {
    res.status(400).send("Error saving user:" + error.message);
  }
});

app.post("/login", async (req, res) => {
  try {
    const { emailId, password } = req.body;
    const user = await User.findOne({ emailId: emailId });
    console.log(user);
    if (!user) {
      throw new error("Invalid credentials");
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (isPasswordValid) {
      //create a jwt token
      const token = await user.getJWT();

      res.cookie("token", token);
      res.send("Login successfully");
    } else {
      throw new error("Invalid credentials");
    }
  } catch (error) {
    res.status(400).send("Error : " + error.message);
  }
});

app.get("/profile", userAuth, async (req, res) => {
  try {
    const user = req.user;

    res.send(user);
  } catch (error) {
    res.status(400).send("Error: " + error.message);
  }
});

//Get user by emailid
app.get("/user", async (req, res) => {
  const userEmail = req.body.emailId;
  try {
    const user = await User.find({ emailId: userEmail });
    if (user.length === 0) {
      res.send("somthing went wrong");
    } else {
      res.send(user);
    }
  } catch (error) {
    res.status(400).send("somthing went wrong");
  }
});
//feed api-GET /feed - all get user from the data base
app.get("/feed", async (req, res) => {
  try {
    const user = await User.find({});
    res.send(user);
  } catch (error) {
    res.status(400).send("something went wrong");
  }
});

//delete user
app.delete("/delete", async (req, res) => {
  const userId = req.body.userId;
  try {
    const user = await User.findByIdAndDelete({ _id: userId });
    res.send("User Deleted successfully");
  } catch (error) {
    res.status(400).send("Somthing went wrong!");
  }
});
app.patch("/update/:userId", async (req, res) => {
  const userId = req.params?.userId;
  const data = req.body;

  try {
    const ALLOWED_UPDATE = ["userId", "photoUrl", "about", "gender", "age"];
    const isUpdateAllowed = Object.keys(data).every((k) =>
      ALLOWED_UPDATE.includes(k),
    );
    if (!isUpdateAllowed) {
      throw new error("update not allowed");
    }
    if (data.skills.length > 10) {
      throw new error("Skills can not be more then 10");
    }
    const user = await User.findByIdAndUpdate(userId, data);
    res.send("Update user successfully");
  } catch (error) {
    res.status(400).send("Somthing went wrong!:" + error);
  }
});

app.post("/sendUserConnectionRequest", userAuth, async (req, res) => {
  const user = req.user;
  res.send(user.firstName + "connection request send successfully");
});

connectDB()
  .then(() => {
    console.log("MongoDB Connected");
    app.listen(7777, () => {
      console.log("Server is successfully listening on port 7777...");
    });
  })
  .catch((err) => console.log(err));
