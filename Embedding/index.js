
import { MongoClient } from "mongodb";
import { OpenAIEmbeddings } from "@langchain/openai";

const client = new MongoClient("mongodb+srv://Hamada:1FVYyOc6Ru187AJ9@cluster0.1ehoswl.mongodb.net/?appName=Cluster0");
async function main() {
  await client.connect();
  
  const collection = client.db("rag_example").collection("animals");

  // Insert documents with embeddings
  const docs = [
    {
      id: 1,
      text: "Lions are social big cats that live in prides and are known for their strength, courage, and loud roars that can be heard up to 8 kilometers away."
    },
    {
      id: 2,
      text: "Elephants are intelligent mammals that form close family bonds and use their trunks for communication, feeding, and even showing affection."
    },
    {
      id: 3,
      text: "Dolphins are highly intelligent marine mammals known for their playful nature, problem-solving skills, and complex communication systems."
    },
    {
      id: 4,
      text: "Cheetahs are the fastest land animals, capable of reaching speeds over 100 km/h in short bursts while chasing prey."
    },
    {
      id: 5,
      text: "Owls are nocturnal birds of prey with excellent night vision and silent flight, often symbolizing wisdom in many cultures."
    },
    {
      id: 6,
      text: "Penguins are flightless birds adapted for swimming, living mainly in the Southern Hemisphere, and forming large, cooperative colonies."
    },
    {
      id: 7,
      text: "Wolves are pack animals that communicate through howls and work together to hunt and care for their young."
    },
    {
      id: 8,
      text: "Kangaroos are marsupials native to Australia, recognized for their strong hind legs and pouches used to carry their young."
    },
    {
      id: 9,
      text: "Giraffes are the tallest land animals, using their long necks to feed on leaves high up in trees and spot predators from a distance."
    },
    {
      id: 10,
      text: "Octopuses are intelligent sea creatures with eight arms, capable of camouflage and problem-solving in their environments."
    },
    {
      id: 11,
      text: "Bald eagles are powerful birds of prey and a symbol of freedom, known for their sharp eyesight and impressive hunting abilities."
    },
    {
      id: 12,
      text: "Pandas are gentle bears native to China, spending most of their time eating bamboo and living solitary lives in mountain forests."
    },
    {
      id: 13,
      text: "Foxes are adaptable mammals known for their cunning behavior, agility, and ability to thrive in diverse environments."
    },
    {
      id: 14,
      text: "Tigers are solitary and powerful predators with distinctive stripes, representing strength and independence in many cultures."
    },
    {
      id: 15,
      text: "Horses are strong, social animals that have been companions to humans for thousands of years in travel, work, and sport."
    },
    {
      id: 16,
      text: "Raccoons are intelligent and curious nocturnal animals known for their dexterous front paws and masked facial markings."
    },
    {
      id: 17,
      text: "Chimpanzees share around 98% of their DNA with humans and display complex emotions, tool use, and strong social bonds."
    },
    {
      id: 18,
      text: "Turtles are ancient reptiles known for their hard shells, longevity, and calm, deliberate movements on land and in water."
    },
    {
      id: 19,
      text: "Peacocks are colorful birds famous for their vibrant tail feathers, which they fan out during courtship displays to attract mates."
    },
    {
      id: 20,
      text: "Bees are hardworking insects vital for pollination, living in highly organized colonies led by a single queen."
    }
  ];

  await collection.deleteMany({}); // Clear existing documents

  for (const doc of docs) {
    const [embedding] = await embeddings.embedDocuments([doc.text]);
    await collection.insertOne({ ...doc, embedding });
  }

  // Search
  const query = "Which animal is the strongest?";
  const queryEmbedding = await embeddings.embedQuery(query);

  const results = await collection.aggregate([
    {
      $vectorSearch: {
        index: "vector_index",
        queryVector: queryEmbedding,
        path: "embedding",
        numCandidates: 10,
        limit: 5,
      },
    },
  ]).toArray();

  console.log("Query:", query);
  results.forEach(r => console.log("-", r.text));

  await client.close();
}

main().catch(console.error);