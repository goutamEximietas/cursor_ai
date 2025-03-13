'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.removeColumn('Feedbacks', 'feedback'); //to remove the old column
  },
  down: async (queryInterface: any, Sequelize: any) => {
    // Add the old column
    await queryInterface.addColumn('Feedbacks', 'feedback', {
      type: Sequelize.JSONB,
      allowNull: true,
    });
    // Fetch the existing data from feedbacks and skillScores
    const records = await queryInterface.sequelize.query(
      'SELECT "feedbackID", feedbacks, "skillScores" FROM "Feedbacks"',
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );

    for (const record of records) {
      try {
        let feedbackData = { questionAsked: '', answers: '', skillScores: {} };

        // Merge feedbacks array into feedback object
        if (
          record.feedbacks &&
          Array.isArray(record.feedbacks) &&
          record.feedbacks.length > 0
        ) {
          feedbackData.questionAsked = record.feedbacks[0].question || '';
          feedbackData.answers = record.feedbacks[0].answer || '';
        }

        // Add skillScores if present
        if (record.skillScores) {
          feedbackData.skillScores = record.skillScores;
        }
        // Convert merged object to JSON string and update the feedback column
        await queryInterface.sequelize.query(
          `UPDATE "Feedbacks" 
         SET feedback = :feedback 
         WHERE "feedbackID" = :id`,
          {
            replacements: {
              id: record.feedbackID,
              feedback: JSON.stringify(feedbackData),
            },
            type: queryInterface.sequelize.QueryTypes.UPDATE,
          },
        );
      } catch (error) {
        console.error(`Error processing record ${record.feedbackID}:`, error);
      }
    }
  },
};
