'use strict';

module.exports = {
    up: async (queryInterface: any, Sequelize: any) => {
        // Update overallRemarks from string to Text
        await queryInterface.changeColumn('Feedbacks', 'overallRemarks', {
            type: Sequelize.TEXT,
        });
    },

    down: async (queryInterface: any, Sequelize: any) => {

        await queryInterface.changeColumn('Feedbacks', 'overallRemarks', {
            type: Sequelize.STRING,
        });
    },
};
