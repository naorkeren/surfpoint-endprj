// Script to add live camera to Olga Beach
const { connect } = require('./db');
const Beach = require('./models/Beach');
const LiveCam = require('./models/LiveCam');

async function addOlgaCamera() {
  try {
    console.log('🔗 Connecting to database...');
    await connect();
    console.log('✅ Database connection established\n');

    // Find Olga Beach
    const olgaBeach = await Beach.findOne({ name: 'Olga Beach' });
    
    if (!olgaBeach) {
      console.log('❌ Olga Beach not found in database');
      return;
    }

    console.log(`🏖️ Found Olga Beach: ${olgaBeach.name} (ID: ${olgaBeach._id})`);

    // Check if camera already exists
    const existingCamera = await LiveCam.findOne({ beachId: olgaBeach._id });
    
    if (existingCamera) {
      console.log('📹 Camera already exists for Olga Beach:');
      console.log(`   Camera ID: ${existingCamera._id}`);
      console.log(`   Stream URL: ${existingCamera.streamUrl}`);
      console.log(`   Provider: ${existingCamera.provider}`);
      console.log(`   Is Active: ${existingCamera.isActive}`);
      
      // Update existing camera
      existingCamera.streamUrl = 'https://www.ipcamlive.com/seacamera';
      existingCamera.provider = 'custom';
      existingCamera.isActive = true;
      existingCamera.title = 'Live Beach Camera - Olga Beach';
      existingCamera.description = 'Live camera feed from Olga Beach';
      
      await existingCamera.save();
      console.log('✅ Updated existing camera with new URL');
    } else {
      // Create new camera
      const newCamera = new LiveCam({
        beachId: olgaBeach._id,
        streamUrl: 'https://www.ipcamlive.com/seacamera',
        provider: 'custom',
        isActive: true,
        title: 'Live Beach Camera - Olga Beach',
        description: 'Live camera feed from Olga Beach'
      });
      
      await newCamera.save();
      console.log('✅ Created new camera for Olga Beach');
    }

    // Update beach hasCamera flag
    olgaBeach.hasCamera = true;
    await olgaBeach.save();
    console.log('✅ Updated beach hasCamera flag to true');

    console.log('\n🎉 Successfully added live camera to Olga Beach!');
    console.log('📹 Camera URL: https://www.ipcamlive.com/seacamera');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    process.exit(0);
  }
}

// Run the script
if (require.main === module) {
  addOlgaCamera();
}
