'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add the new columns
    await queryInterface.addColumn('Feedbacks', 'feedbacks', {
      type: Sequelize.JSONB,
      allowNull: true,
    });

    await queryInterface.addColumn('Feedbacks', 'skillScores', {
      type: Sequelize.JSONB,
      allowNull: true,
    });

    // Transform the data
    const records = await queryInterface.sequelize.query(
      'SELECT "feedbackID", feedback FROM "Feedbacks" WHERE feedback IS NOT NULL',
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );
    for (const record of records) {
      try {
        const feedbackJson =
          typeof record.feedback === 'string'
            ? JSON.parse(record.feedback)
            : record.feedback;

        // Create the feedbacks array with question-answer pairs
        const feedbacks = [
          {
            question: feedbackJson.questionAsked || '',
            answer: feedbackJson.answers || '',
          },
        ];

        // Extract the skillScores object
        const skillScores = feedbackJson.skillScores || {};
        // Update the record with the new columns
        await queryInterface.sequelize.query(
          `UPDATE "Feedbacks" 
           SET feedbacks = :feedbacks, "skillScores" = :skillScores 
           WHERE "feedbackID" = :id`,
          {
            replacements: {
              id: record.feedbackID,
              feedbacks: JSON.stringify(feedbacks),
              skillScores: JSON.stringify(skillScores),
            },
            type: queryInterface.sequelize.QueryTypes.UPDATE,
          },
        );
      } catch (error) {
        console.error(`Error processing record ${record.feedbackID}:`, error);
      }
    }
  },
  down: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.removeColumn('Feedbacks', 'feedbacks');
    await queryInterface.removeColumn('Feedbacks', 'skillScores');
  },
};
