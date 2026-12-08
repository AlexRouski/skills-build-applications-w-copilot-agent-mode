import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Team, User } from '../src/models/index.js';

let mongo: MongoMemoryServer;
const app = createApp();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 60_000);
afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});
beforeEach(async () => {
  await Promise.all([Team.deleteMany({}), User.deleteMany({})]);
});

describe('Team member details regression', () => {
  it('adds human-readable member details without changing member IDs', async () => {
    const member = await User.create({
      name: 'Mona',
      email: 'mona@example.com',
      fitnessGoal: 'endurance',
    });
    const team = await Team.create({
      name: 'Octocats',
      mascot: 'Mona',
      members: [member._id],
    });

    const response = await request(app).get('/api/teams');

    expect(response.status).toBe(200);
    expect(response.body.teams).toHaveLength(1);
    expect(response.body.teams[0].members).toEqual([member._id.toString()]);
    expect(response.body.teams[0].memberDetails).toEqual([
      { id: member._id.toString(), name: 'Mona' },
    ]);
    expect(response.body.teams[0]._id).toBe(team._id.toString());
  });
});
